import type { ApiError } from '../../api/errors'
import type { BloqueoDia, EstadoTurno, FranjaHoraria, TurnoAgendaResponse } from '../../api/types'
import type { ChipVariant } from '../../components/ui'
import { partesDeFecha, textoFecha } from './bloqueos'
import { partesEnZona, sumarDias } from './fechasEnZona'
import { capitalizar } from './horarios'

// Lógica de la agenda del barbero, sin React: fechas locales "YYYY-MM-DD" y horas "HH:mm" de la barbería.

export const MINUTOS_DIA = 24 * 60

const dos = (n: number) => String(n).padStart(2, '0')

/** "HH:mm" → minutos desde las 00:00. */
export const aMinutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5))

/** Minutos desde las 00:00 → "HH:mm". */
export const aHora = (minutos: number) => `${dos(Math.floor(minutos / 60))}:${dos(minutos % 60)}`

/** Una fecha "YYYY-MM-DD" válida (la que viene en la URL). */
export function esFecha(texto: string | null): texto is string {
  if (!texto || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false
  return sumarDias(texto, 0) === texto
}

/** Lunes a domingo de la semana de `fecha`: `desde`, `hasta` y los 7 días. */
export function semanaDe(fecha: string) {
  const { diaSemana } = partesDeFecha(fecha)
  // diaSemana: 0 = domingo. El domingo cierra la semana que empezó el lunes anterior.
  const desde = sumarDias(fecha, -((diaSemana + 6) % 7))
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(desde, i))
  return { desde, hasta: dias[6], dias }
}

/** "Lun 15 dic". */
export const textoDia = (fecha: string) => capitalizar(textoFecha(partesDeFecha(fecha)))

/** "Hoy", "Mañana", "Ayer" o "Lun 15 dic". */
export function textoDiaRelativo(fecha: string, hoy: string) {
  if (fecha === hoy) return 'Hoy'
  if (fecha === sumarDias(hoy, 1)) return 'Mañana'
  if (fecha === sumarDias(hoy, -1)) return 'Ayer'
  return textoDia(fecha)
}

/** "15 dic al 21 dic". */
export function textoSemana(desde: string, hasta: string) {
  const sinDia = (fecha: string) => textoFecha(partesDeFecha(fecha)).split(' ').slice(1).join(' ')
  return `${sinDia(desde)} al ${sinDia(hasta)}`
}

/** Minuto del día `fecha` en que cae el instante: 0 si es de un día anterior, 1440 si es de uno posterior. */
export function minutoEnDia(instante: string, fecha: string, zona: string) {
  const p = partesEnZona(instante, zona)
  if (p.fecha < fecha) return 0
  if (p.fecha > fecha) return MINUTOS_DIA
  return aMinutos(p.hora)
}

/** Estados que ocupan el horario: AUSENTE y CANCELADO lo liberan. */
export const ocupaHorario = (estado: EstadoTurno) => estado === 'CONFIRMADO' || estado === 'COMPLETADO'

export type Hueco = { inicio: string; fin: string }

type Intervalo = [number, number]

/** Resta de `base` los intervalos ocupados (cualquier orden, pueden superponerse). */
function restar(base: Intervalo, ocupados: Intervalo[]): Intervalo[] {
  let libres: Intervalo[] = [base]
  for (const [oi, of] of ocupados) {
    libres = libres.flatMap(([li, lf]): Intervalo[] => {
      if (of <= li || oi >= lf) return [[li, lf]]
      const partes: Intervalo[] = []
      if (oi > li) partes.push([li, oi])
      if (of < lf) partes.push([of, lf])
      return partes
    })
  }
  return libres
}

type DatosHuecos = {
  fecha: string
  zona: string
  /** Mis horarios: se usan las franjas del día de la semana de `fecha`. */
  franjas: FranjaHoraria[]
  turnos: TurnoAgendaResponse[]
  bloqueos: BloqueoDia[]
  /** Minutos que el barbero se deja libres después de cada turno (`pausaEntreTurnosMin` de la barbería). */
  pausaEntreTurnosMin: number
  /** Con `ahora`, un día pasado no tiene huecos y en el de hoy arrancan desde la hora actual. */
  ahora?: Date
}

/**
 * Horarios libres del día: las franjas de atención menos los turnos que ocupan (cada uno con la pausa después:
 * [inicio, fin + pausa)) y menos los bloqueos. En "HH:mm", ordenados.
 */
export function huecosDelDia({
  fecha,
  zona,
  franjas,
  turnos,
  bloqueos,
  pausaEntreTurnosMin,
  ahora,
}: DatosHuecos): Hueco[] {
  const { diaSemana } = partesDeFecha(fecha)
  let desde = 0
  if (ahora) {
    desde = minutoEnDia(ahora.toISOString(), fecha, zona)
    if (desde >= MINUTOS_DIA) return []
  }
  const ocupados: Intervalo[] = [
    ...turnos
      .filter((turno) => ocupaHorario(turno.estado))
      .map((turno): Intervalo => [
        minutoEnDia(turno.inicio, fecha, zona),
        Math.min(MINUTOS_DIA, minutoEnDia(turno.fin, fecha, zona) + pausaEntreTurnosMin),
      ]),
    ...bloqueos.map((b): Intervalo => [minutoEnDia(b.inicio, fecha, zona), minutoEnDia(b.fin, fecha, zona)]),
    [0, desde],
  ]
  return franjas
    .filter((franja) => franja.diaSemana === diaSemana)
    .flatMap((franja) => restar([aMinutos(franja.horaInicio), aMinutos(franja.horaFin)], ocupados))
    .filter(([inicio, fin]) => fin > inicio)
    .sort((a, b) => a[0] - b[0])
    .map(([inicio, fin]) => ({ inicio: aHora(inicio), fin: aHora(fin) }))
}

/** Cómo se lee un bloqueo dentro de un día: "Todo el día" o "14:00 a 18:00". */
export function textoBloqueoEnDia(bloqueo: BloqueoDia, fecha: string, zona: string) {
  const inicio = minutoEnDia(bloqueo.inicio, fecha, zona)
  const fin = minutoEnDia(bloqueo.fin, fecha, zona)
  if (inicio === 0 && fin === MINUTOS_DIA) return 'Todo el día'
  // Un bloqueo que termina a las 00:00 del día siguiente se lee "hasta las 24:00" como "hasta el final del día".
  return fin === MINUTOS_DIA ? `Desde las ${aHora(inicio)}` : `${aHora(inicio)} a ${aHora(fin)}`
}

export type AccionDisponible = 'completar' | 'ausente' | 'revertir' | 'cancelar'

/**
 * Lo que se puede hacer con el turno, según las reglas del backend: un confirmado que no empezó se puede cancelar; uno
 * que ya empezó se completa o se marca que no vino; completado y ausente se revierten; cancelado, nada.
 */
export function accionesDe(
  turno: Pick<TurnoAgendaResponse, 'estado' | 'inicio'>,
  ahora: Date,
): AccionDisponible[] {
  switch (turno.estado) {
    case 'CONFIRMADO':
      return Date.parse(turno.inicio) > ahora.getTime() ? ['cancelar'] : ['completar', 'ausente']
    case 'COMPLETADO':
    case 'AUSENTE':
      return ['revertir']
    case 'CANCELADO':
      return []
  }
}

/** Texto y color del chip de estado. */
export function estadoDe(turno: Pick<TurnoAgendaResponse, 'estado' | 'canceladoPor'>): {
  texto: string
  variante: ChipVariant
} {
  switch (turno.estado) {
    case 'CONFIRMADO':
      return { texto: 'Confirmado', variante: 'neutro' }
    case 'COMPLETADO':
      return { texto: 'Completado', variante: 'disponible' }
    case 'AUSENTE':
      return { texto: 'No vino', variante: 'aviso' }
    case 'CANCELADO':
      return {
        texto: turno.canceladoPor === 'CLIENTE' ? 'Lo canceló el cliente' : 'Lo cancelaste vos',
        variante: 'neutro',
      }
  }
}

/** Los que cuentan para el total del día: los que no se cancelaron ni faltaron. */
export function resumenTurnos(turnos: TurnoAgendaResponse[]) {
  const vigentes = turnos.filter((turno) => ocupaHorario(turno.estado))
  return {
    cantidad: vigentes.length,
    total: vigentes.reduce((suma, turno) => suma + turno.precio, 0),
  }
}

/** "1 turno", "3 turnos", "Sin turnos". */
export function textoCantidad(cantidad: number) {
  if (cantidad === 0) return 'Sin turnos'
  return cantidad === 1 ? '1 turno' : `${cantidad} turnos`
}

/** Mensaje armado para escribirle al cliente por su turno. */
export function mensajeWhatsApp(turno: TurnoAgendaResponse, nombreBarberia: string, zona: string) {
  const p = partesEnZona(turno.inicio, zona)
  const nombre = turno.cliente.nombre.trim().split(/\s+/)[0]
  return `Hola ${nombre}, te escribo de ${nombreBarberia} por tu turno del ${textoFecha(p)} a las ${p.hora}.`
}

/**
 * Link de WhatsApp (wa.me) con el mensaje. El número va con código de país y sin símbolos: si ya trae "+" o empieza
 * con 54 se deja; si no, se toma como celular argentino (se saca el 0 de larga distancia y va 549 adelante).
 * null si no hay celular o es muy corto.
 */
export function linkWhatsApp(telefono: string | null, mensaje: string): string | null {
  if (!telefono) return null
  let digitos = telefono.replace(/\D/g, '')
  if (digitos.startsWith('00')) digitos = digitos.slice(2)
  else if (!telefono.trim().startsWith('+') && !digitos.startsWith('54')) {
    digitos = digitos.replace(/^0+/, '')
    if (digitos.length < 8) return null
    digitos = `549${digitos}`
  }
  if (digitos.length < 8) return null
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensaje)}`
}

/**
 * Después de un error al cambiar el estado, si conviene cerrar el detalle: el turno ya no está como se veía
 * (ESTADO_INVALIDO, NO_CANCELABLE) o ya no existe (404). La agenda se relee igual.
 */
export function cierraDetalle(error: ApiError) {
  return error.status === 404 || error.codigo === 'ESTADO_INVALIDO' || error.codigo === 'NO_CANCELABLE'
}
