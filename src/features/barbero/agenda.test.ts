import { describe, expect, it } from 'vitest'
import { ApiError } from '../../api/errors'
import type { BloqueoDia, EstadoTurno, FranjaHoraria, TurnoAgendaResponse } from '../../api/types'
import { linkWhatsApp } from '../../lib/whatsapp'
import {
  accionesDe,
  cierraDetalle,
  diaAlCambiarMes,
  diasDelMes,
  esFecha,
  esHora,
  estadoEnAgenda,
  estadoEnDetalle,
  estadoDe,
  huecosDelDia,
  MENSAJE_ESTADO_INVALIDO,
  MENSAJE_FUERA_DE_PLAZO,
  mensajeErrorTurno,
  mensajeRecordatorio,
  mensajeWhatsApp,
  mesDe,
  puedeRecordar,
  resumenTurnos,
  revertirDejaCompletado,
  semanaDe,
  textoBloqueoEnDia,
  textoDiaRelativo,
  textoDuracion,
  textoMesAgenda,
  textoSemana,
} from './agenda'

const ZONA = 'America/Argentina/Buenos_Aires'

/** Turno del martes 15 de diciembre de 2026, horas de Buenos Aires. */
function turno(inicio: string, fin: string, estado: EstadoTurno = 'CONFIRMADO', id = 1): TurnoAgendaResponse {
  return {
    id,
    inicio: `2026-12-15T${inicio}:00-03:00`,
    fin: `2026-12-15T${fin}:00-03:00`,
    estado,
    precio: 8000,
    servicio: { nombre: 'Corte', duracionMin: 30 },
    cliente: { nombre: 'Juan Pérez', telefono: '11 5555-5555' },
    canceladoPor: null,
    puedeMarcarAusente: estado !== 'CANCELADO' && estado !== 'AUSENTE',
    ausenteHasta: estado === 'CANCELADO' ? null : `2026-12-22T${fin}:00-03:00`,
  }
}

const bloqueo = (inicio: string, fin: string): BloqueoDia => ({ id: 1, inicio, fin, motivo: null })

/** Martes (2) de 9 a 13 y de 14 a 18; el miércoles no importa. */
const FRANJAS: FranjaHoraria[] = [
  { diaSemana: 2, horaInicio: '09:00', horaFin: '13:00' },
  { diaSemana: 2, horaInicio: '14:00', horaFin: '18:00' },
  { diaSemana: 3, horaInicio: '09:00', horaFin: '18:00' },
]

const TURNOS = [
  turno('10:00', '10:30'),
  turno('11:00', '11:45', 'AUSENTE', 2),
  turno('15:00', '16:00', 'COMPLETADO', 3),
  turno('12:00', '12:30', 'CANCELADO', 4),
]
const BLOQUEOS = [bloqueo('2026-12-15T16:30:00-03:00', '2026-12-15T17:00:00-03:00')]

const base = {
  fecha: '2026-12-15',
  zona: ZONA,
  franjas: FRANJAS,
  turnos: TURNOS,
  bloqueos: BLOQUEOS,
  pausaEntreTurnosMin: 0,
}

describe('semanaDe', () => {
  it('va de lunes a domingo', () => {
    expect(semanaDe('2026-12-10')).toEqual({
      desde: '2026-12-07',
      hasta: '2026-12-13',
      dias: [
        '2026-12-07',
        '2026-12-08',
        '2026-12-09',
        '2026-12-10',
        '2026-12-11',
        '2026-12-12',
        '2026-12-13',
      ],
    })
  })

  it('el domingo es el último día de su semana y el lunes el primero', () => {
    expect(semanaDe('2026-12-13').desde).toBe('2026-12-07')
    expect(semanaDe('2026-12-14').desde).toBe('2026-12-14')
  })

  it('cruza meses y años', () => {
    expect(semanaDe('2027-01-01')).toMatchObject({ desde: '2026-12-28', hasta: '2027-01-03' })
  })
})

describe('el mes de la tira', () => {
  it('mesDe da el año y el mes de la fecha', () => {
    expect(mesDe('2026-12-10')).toEqual({ anio: 2026, mes: 12 })
  })

  it.each([
    [2026, 12, 31],
    [2026, 11, 30],
    [2027, 2, 28],
    [2028, 2, 29],
  ])('%i-%i tiene %i días, del 1 al último', (anio, mes, cantidad) => {
    const dias = diasDelMes({ anio, mes })
    const prefijo = `${anio}-${String(mes).padStart(2, '0')}`
    expect(dias).toHaveLength(cantidad)
    expect(dias[0]).toBe(`${prefijo}-01`)
    expect(dias.at(-1)).toBe(`${prefijo}-${cantidad}`)
    expect(dias.every((d) => d.startsWith(prefijo))).toBe(true)
  })

  it('el texto lleva el año solo si no es el actual', () => {
    expect(textoMesAgenda({ anio: 2026, mes: 12 }, '2026-12-10')).toBe('Diciembre')
    expect(textoMesAgenda({ anio: 2027, mes: 1 }, '2026-12-10')).toBe('Enero 2027')
    expect(textoMesAgenda({ anio: 2026, mes: 12 }, '2027-01-02')).toBe('Diciembre 2026')
  })

  it('al cambiar de mes queda elegido hoy en el mes actual y el 1 en los demás', () => {
    expect(diaAlCambiarMes({ anio: 2026, mes: 12 }, '2026-12-10')).toBe('2026-12-10')
    expect(diaAlCambiarMes({ anio: 2026, mes: 11 }, '2026-12-10')).toBe('2026-11-01')
    // El mismo mes de otro año no es el actual.
    expect(diaAlCambiarMes({ anio: 2027, mes: 12 }, '2026-12-10')).toBe('2027-12-01')
  })
})

describe('textos de fechas', () => {
  it('esFecha solo acepta fechas reales', () => {
    expect(esFecha('2026-12-15')).toBe(true)
    expect(esFecha('2026-02-30')).toBe(false)
    expect(esFecha('mañana')).toBe(false)
    expect(esFecha(null)).toBe(false)
  })

  it('esHora solo acepta "HH:mm" reales', () => {
    expect(esHora('09:30')).toBe(true)
    expect(esHora('23:59')).toBe(true)
    expect(esHora('24:00')).toBe(false)
    expect(esHora('9:30')).toBe(false)
    expect(esHora(null)).toBe(false)
  })

  it('la duración', () => {
    expect(textoDuracion(45)).toBe('45 min')
    expect(textoDuracion(60)).toBe('1 h')
    expect(textoDuracion(90)).toBe('1 h 30 min')
    expect(textoDuracion(180)).toBe('3 h')
  })

  it('el día relativo a hoy', () => {
    expect(textoDiaRelativo('2026-12-10', '2026-12-10')).toBe('Hoy')
    expect(textoDiaRelativo('2026-12-11', '2026-12-10')).toBe('Mañana')
    expect(textoDiaRelativo('2026-12-09', '2026-12-10')).toBe('Ayer')
    expect(textoDiaRelativo('2026-12-15', '2026-12-10')).toBe('Mar 15 dic')
  })

  it('el rango de la semana, con cruce de mes y de año', () => {
    expect(textoSemana('2026-12-21', '2026-12-27')).toBe('21 – 27 dic')
    expect(textoSemana('2026-11-30', '2026-12-06')).toBe('30 nov – 6 dic')
    expect(textoSemana('2026-12-28', '2027-01-03')).toBe('28 dic 2026 – 3 ene 2027')
  })
})

describe('huecosDelDia', () => {
  it('resta de las franjas los turnos que ocupan y los bloqueos; ausentes y cancelados liberan', () => {
    expect(huecosDelDia(base)).toEqual([
      { inicio: '09:00', fin: '10:00' },
      { inicio: '10:30', fin: '13:00' },
      { inicio: '14:00', fin: '15:00' },
      { inicio: '16:00', fin: '16:30' },
      { inicio: '17:00', fin: '18:00' },
    ])
  })

  it('cada turno ocupa también la pausa entre turnos de la barbería: [inicio, fin + pausa)', () => {
    expect(huecosDelDia({ ...base, pausaEntreTurnosMin: 10 })).toEqual([
      { inicio: '09:00', fin: '10:00' },
      { inicio: '10:40', fin: '13:00' },
      { inicio: '14:00', fin: '15:00' },
      { inicio: '16:10', fin: '16:30' },
      { inicio: '17:00', fin: '18:00' },
    ])
  })

  it('la pausa que tapa el resto de la franja no deja un hueco', () => {
    const huecos = huecosDelDia({
      ...base,
      turnos: [turno('12:30', '12:50')],
      bloqueos: [],
      pausaEntreTurnosMin: 15,
    })
    expect(huecos).toContainEqual({ inicio: '09:00', fin: '12:30' })
    expect(huecos.some((h) => h.inicio === '13:05' || h.fin === '13:00')).toBe(false)
  })

  it('sin franjas ese día no hay huecos', () => {
    expect(huecosDelDia({ ...base, fecha: '2026-12-14' })).toEqual([])
  })

  it('un bloqueo de varios días tapa el día entero', () => {
    const vacaciones = bloqueo('2026-12-14T00:00:00-03:00', '2026-12-17T00:00:00-03:00')
    expect(huecosDelDia({ ...base, bloqueos: [vacaciones] })).toEqual([])
  })

  it('hoy arranca desde la hora actual; un día pasado no tiene huecos', () => {
    const mediodia = new Date('2026-12-15T15:00:00Z') // 12:00 en Buenos Aires
    expect(huecosDelDia({ ...base, ahora: mediodia })[0]).toEqual({ inicio: '12:00', fin: '13:00' })
    expect(huecosDelDia({ ...base, ahora: new Date('2026-12-16T15:00:00Z') })).toEqual([])
  })

  it('la hora actual se redondea hacia arriba a 15 minutos', () => {
    const alas = (hora: string) => new Date(`2026-12-15T${hora}:00-03:00`)
    const primero = (hora: string) => huecosDelDia({ ...base, ahora: alas(hora) })[0]
    expect(primero('12:19')).toEqual({ inicio: '12:30', fin: '13:00' })
    expect(primero('12:01')).toEqual({ inicio: '12:15', fin: '13:00' })
    expect(primero('12:15')).toEqual({ inicio: '12:15', fin: '13:00' })
    // Redondeado llega al cierre de la franja: el primero es el de la tarde.
    expect(primero('12:50')).toEqual({ inicio: '14:00', fin: '15:00' })
    // Cerca de la medianoche no se pasa de día.
    expect(huecosDelDia({ ...base, ahora: alas('23:55') })).toEqual([])
  })

  it('un hueco que arranca al terminar un turno conserva su hora', () => {
    const huecos = huecosDelDia({
      ...base,
      pausaEntreTurnosMin: 10,
      ahora: new Date('2026-12-15T10:20:00-03:00'),
    })
    expect(huecos[0]).toEqual({ inicio: '10:40', fin: '13:00' })
  })
})

describe('textoBloqueoEnDia', () => {
  it('parcial, desde una hora o el día entero', () => {
    expect(textoBloqueoEnDia(BLOQUEOS[0], '2026-12-15', ZONA)).toBe('16:30 a 17:00')
    const largo = bloqueo('2026-12-15T14:00:00-03:00', '2026-12-17T00:00:00-03:00')
    expect(textoBloqueoEnDia(largo, '2026-12-15', ZONA)).toBe('Desde las 14:00')
    expect(textoBloqueoEnDia(largo, '2026-12-16', ZONA)).toBe('Todo el día')
  })
})

describe('accionesDe', () => {
  const antes = new Date('2026-12-15T12:00:00Z') // 09:00 local: el turno de las 10 no empezó
  const despues = new Date('2026-12-15T13:05:00Z') // 10:05 local: ya empezó

  it('confirmado que no empezó: solo cancelar', () => {
    expect(accionesDe(turno('10:00', '10:30'), antes)).toEqual(['cancelar'])
  })

  const termino = new Date('2026-12-15T14:00:00Z') // 11:00 local: ya terminó
  const vencido = new Date('2026-12-22T14:00:00Z') // 11:00 local del 22: pasaron los 7 días

  it('confirmado en curso: completar o "no vino" (ya no se cancela)', () => {
    expect(accionesDe(turno('10:00', '10:30'), despues)).toEqual(['completar', 'ausente'])
    expect(accionesDe({ ...turno('10:00', '10:30'), puedeMarcarAusente: false }, despues)).toEqual([
      'completar',
    ])
  })

  it('ya terminado (completado, o confirmado hasta releer): solo "no vino", nunca completar', () => {
    expect(accionesDe(turno('10:00', '10:30', 'COMPLETADO'), termino)).toEqual(['ausente'])
    expect(accionesDe(turno('10:00', '10:30'), termino)).toEqual(['ausente'])
  })

  it('sin puedeMarcarAusente, un completado terminado no tiene acciones', () => {
    const t = { ...turno('10:00', '10:30', 'COMPLETADO'), puedeMarcarAusente: false }
    expect(accionesDe(t, vencido)).toEqual([])
  })

  it('completado antes de que termine: vuelve a confirmado', () => {
    expect(accionesDe(turno('10:00', '10:30', 'COMPLETADO'), despues)).toEqual(['revertir'])
  })

  it('ausente: se deshace dentro del plazo (ausenteHasta)', () => {
    expect(accionesDe(turno('10:00', '10:30', 'AUSENTE'), despues)).toEqual(['revertir'])
    expect(accionesDe(turno('10:00', '10:30', 'AUSENTE'), termino)).toEqual(['revertir'])
    expect(accionesDe(turno('10:00', '10:30', 'AUSENTE'), vencido)).toEqual([])
  })

  it('cancelado no tiene acciones', () => {
    expect(accionesDe(turno('10:00', '10:30', 'CANCELADO'), antes)).toEqual([])
    expect(accionesDe(turno('10:00', '10:30', 'CANCELADO'), termino)).toEqual([])
  })

  it('deshacer un ausente terminado lo deja completado; uno en curso, confirmado', () => {
    expect(revertirDejaCompletado(turno('10:00', '10:30', 'AUSENTE'), termino)).toBe(true)
    expect(revertirDejaCompletado(turno('10:00', '10:30', 'AUSENTE'), despues)).toBe(false)
  })
})

describe('estadoEnAgenda', () => {
  const alas = (hora: string) => new Date(`2026-12-15T${hora}:00-03:00`)

  it('un confirmado es próximo, está en curso o (ya terminado) se ve completado, nunca "sin completar"', () => {
    const t = turno('10:00', '10:30')
    expect(estadoEnAgenda(t, alas('09:59'))).toEqual({ texto: 'Próximo', variante: 'neutro' })
    expect(estadoEnAgenda(t, alas('10:00'))).toEqual({ texto: 'En curso', variante: 'oro' })
    expect(estadoEnAgenda(t, alas('10:29'))).toEqual({ texto: 'En curso', variante: 'oro' })
    expect(estadoEnAgenda(t, alas('10:30'))).toEqual({ texto: 'Completado', variante: 'disponible' })
  })

  it('en el detalle, un confirmado terminado también se ve completado', () => {
    const t = turno('10:00', '10:30')
    expect(estadoEnDetalle(t, alas('10:10')).texto).toBe('Confirmado')
    expect(estadoEnDetalle(t, alas('10:30')).texto).toBe('Completado')
    expect(estadoEnDetalle(turno('10:00', '10:30', 'AUSENTE'), alas('10:30')).texto).toBe('No vino')
  })

  it('los demás estados no dependen de la hora', () => {
    const durante = alas('10:10')
    expect(estadoEnAgenda(turno('10:00', '10:30', 'COMPLETADO'), durante)).toEqual({
      texto: 'Completado',
      variante: 'disponible',
    })
    expect(estadoEnAgenda(turno('10:00', '10:30', 'AUSENTE'), durante)).toEqual({
      texto: 'No vino',
      variante: 'aviso',
    })
    expect(estadoEnAgenda(turno('10:00', '10:30', 'CANCELADO'), durante)).toEqual({
      texto: 'Cancelado',
      variante: 'aviso',
    })
  })
})

describe('estadoDe y resumenTurnos', () => {
  it('textos de cada estado', () => {
    expect(estadoDe({ estado: 'AUSENTE', canceladoPor: null }).texto).toBe('No vino')
    expect(estadoDe({ estado: 'CANCELADO', canceladoPor: 'CLIENTE' }).texto).toBe('Lo canceló el cliente')
    expect(estadoDe({ estado: 'CANCELADO', canceladoPor: 'BARBERO' }).texto).toBe('Lo cancelaste vos')
  })

  it('cuenta y suma solo confirmados y completados', () => {
    expect(resumenTurnos(TURNOS)).toEqual({ cantidad: 2, total: 16000 })
  })
})

describe('WhatsApp', () => {
  it('arma el mensaje con el nombre, la barbería, el día y la hora, codificado', () => {
    const mensaje = mensajeWhatsApp(turno('10:00', '10:30'), 'Barbería Lucas', ZONA)
    expect(mensaje).toBe('Hola Juan, te escribo de Barbería Lucas por tu turno del mar 15 dic a las 10:00.')
    expect(linkWhatsApp('11 5555-5555', mensaje)).toBe(
      `https://wa.me/5491155555555?text=${encodeURIComponent(mensaje)}`,
    )
  })
})

describe('Recordatorio', () => {
  // El turno es el martes 15 de diciembre a las 10:00.
  const mensaje = (ahora: string, datos: Partial<TurnoAgendaResponse> = {}) =>
    mensajeRecordatorio({ ...turno('10:00', '10:30'), ...datos }, 'Barbería Lucas', ZONA, new Date(ahora))

  it('hoy, mañana u otra fecha', () => {
    expect(mensaje('2026-12-15T08:00:00-03:00')).toBe(
      'Hola Juan, te recuerdo tu turno de hoy a las 10:00 en Barbería Lucas (Corte). ¡Te esperamos!',
    )
    expect(mensaje('2026-12-14T08:00:00-03:00')).toBe(
      'Hola Juan, te recuerdo tu turno de mañana a las 10:00 en Barbería Lucas (Corte). ¡Te esperamos!',
    )
    expect(mensaje('2026-12-13T08:00:00-03:00')).toBe(
      'Hola Juan, te recuerdo tu turno del martes 15 de diciembre a las 10:00 en Barbería Lucas (Corte). ¡Te esperamos!',
    )
  })

  it('mañana también al cambiar de año', () => {
    const inicio = '2027-01-01T10:00:00-03:00'
    expect(mensaje('2026-12-31T08:00:00-03:00', { inicio })).toContain('tu turno de mañana a las 10:00')
    expect(mensaje('2026-12-30T08:00:00-03:00', { inicio })).toContain(
      'tu turno del viernes 1 de enero a las',
    )
  })

  it('cerca de medianoche, el día es el de la barbería', () => {
    // 23:30 del 14 en Buenos Aires: en UTC ya es 15.
    expect(mensaje('2026-12-15T02:30:00Z')).toContain('tu turno de mañana')
    expect(mensaje('2026-12-15T03:30:00Z')).toContain('tu turno de hoy')
  })

  it('solo confirmados que todavía no empezaron', () => {
    const antes = new Date('2026-12-15T09:59:00-03:00')
    expect(puedeRecordar(turno('10:00', '10:30'), antes)).toBe(true)
    expect(puedeRecordar(turno('10:00', '10:30'), new Date('2026-12-15T10:00:00-03:00'))).toBe(false)
    for (const estado of ['COMPLETADO', 'AUSENTE', 'CANCELADO'] as const) {
      expect(puedeRecordar(turno('10:00', '10:30', estado), antes)).toBe(false)
    }
  })
})

describe('cierraDetalle', () => {
  it('cierra si el turno ya no está como se veía o no existe', () => {
    expect(cierraDetalle(new ApiError({ status: 409, codigo: 'ESTADO_INVALIDO' }))).toBe(true)
    expect(cierraDetalle(new ApiError({ status: 409, codigo: 'NO_CANCELABLE' }))).toBe(true)
    expect(cierraDetalle(new ApiError({ status: 409, codigo: 'FUERA_DE_PLAZO' }))).toBe(true)
    expect(cierraDetalle(new ApiError({ status: 404 }))).toBe(true)
  })

  it('sigue abierto si se puede reintentar más tarde', () => {
    expect(cierraDetalle(new ApiError({ status: 409, codigo: 'TODAVIA_NO_EMPEZO' }))).toBe(false)
    expect(cierraDetalle(new ApiError({ status: 409, codigo: 'HORARIO_OCUPADO' }))).toBe(false)
    expect(cierraDetalle(new ApiError({ status: 0 }))).toBe(false)
  })
})

describe('mensajeErrorTurno', () => {
  it('FUERA_DE_PLAZO y ESTADO_INVALIDO tienen su texto; el resto muestra el detail', () => {
    expect(mensajeErrorTurno(new ApiError({ status: 409, codigo: 'FUERA_DE_PLAZO', detail: 'x' }))).toBe(
      MENSAJE_FUERA_DE_PLAZO,
    )
    expect(mensajeErrorTurno(new ApiError({ status: 409, codigo: 'ESTADO_INVALIDO', detail: 'x' }))).toBe(
      MENSAJE_ESTADO_INVALIDO,
    )
    expect(
      mensajeErrorTurno(
        new ApiError({ status: 409, codigo: 'HORARIO_OCUPADO', detail: 'Ese horario ya lo ocupa otro' }),
      ),
    ).toBe('Ese horario ya lo ocupa otro')
  })
})
