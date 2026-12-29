import type { ApiError } from '../../api/errors'
import type { BloqueoDia, EstadoTurno, FranjaHoraria, TurnoAgendaResponse } from '../../api/types'
import type { ChipVariant } from '../../components/ui'
import { partesEnZona, sumarDias } from '../../lib/fechasEnZona'
import { capitalizar } from '../../lib/texto'
import { nombreMes, partesDeFecha, textoFecha, textoFechaLarga } from '../../lib/textoFechas'
import { claveMes, rangoDelMes, type Mes } from './estadisticas'

// Lógica de la agenda del barbero, sin React: fechas locales "YYYY-MM-DD" y horas "HH:mm" de la barbería.

export const MINUTOS_DIA = 24 * 60

/** Cada cuántos minutos se ofrecen horarios: los chips de Cargar turno y el primer hueco de hoy. */
export const PASO_HORARIOS_MIN = 15

/**
 * Los huecos más cortos no se muestran en la agenda. Es solo de esa lista: Cargar turno usa todos los de huecosDelDia,
 * porque un servicio puede durar menos.
 */
export const HUECO_MINIMO_MIN = 15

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

/** Una hora "HH:mm" válida (la que viene en la URL). */
export const esHora = (texto: string | null): texto is string =>
  texto !== null && /^([01]\d|2[0-3]):[0-5]\d$/.test(texto)

/** "45 min", "1 h", "1 h 30 min". */
export function textoDuracion(minutos: number) {
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  return [horas > 0 && `${horas} h`, (resto > 0 || horas === 0) && `${resto} min`].filter(Boolean).join(' ')
}

/** Lunes a domingo de la semana de `fecha`: `desde`, `hasta` y los 7 días. */
export function semanaDe(fecha: string) {
  const { diaSemana } = partesDeFecha(fecha)
  // diaSemana: 0 = domingo. El domingo cierra la semana que empezó el lunes anterior.
  const desde = sumarDias(fecha, -((diaSemana + 6) % 7))
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(desde, i))
  return { desde, hasta: dias[6], dias }
}

/** El mes en que cae la fecha. */
export const mesDe = (fecha: string): Mes => ({
  anio: Number(fecha.slice(0, 4)),
  mes: partesDeFecha(fecha).mes,
})

/** Todos los días del mes, del 1 al último. */
export function diasDelMes(mes: Mes) {
  const { desde, hasta } = rangoDelMes(mes)
  return Array.from({ length: partesDeFecha(hasta).dia }, (_, i) => sumarDias(desde, i))
}

/** "Diciembre"; si no es del año de `hoy`, "Enero 2027". */
export const textoMesAgenda = ({ anio, mes }: Mes, hoy: string) =>
  anio === mesDe(hoy).anio ? nombreMes(mes) : `${nombreMes(mes)} ${anio}`

/** El día que queda elegido al pasar a otro mes: hoy si es el mes actual; si no, el 1. */
export const diaAlCambiarMes = (mes: Mes, hoy: string) =>
  claveMes(mes) === claveMes(mesDe(hoy)) ? hoy : rangoDelMes(mes).desde

/** "Lun 15 dic". */
export const textoDia = (fecha: string) => capitalizar(textoFecha(partesDeFecha(fecha)))

/** "Hoy", "Mañana", "Ayer" o "Lun 15 dic". */
export function textoDiaRelativo(fecha: string, hoy: string) {
  if (fecha === hoy) return 'Hoy'
  if (fecha === sumarDias(hoy, 1)) return 'Mañana'
  if (fecha === sumarDias(hoy, -1)) return 'Ayer'
  return textoDia(fecha)
}

/** "21 – 27 dic"; si cruza de mes, "28 dic – 3 ene"; si cruza de año, "29 dic 2026 – 4 ene 2027". */
export function textoSemana(desde: string, hasta: string) {
  const anio = (fecha: string) => fecha.slice(0, 4)
  const [, diaDesde, mesDesde] = textoFecha(partesDeFecha(desde)).split(' ')
  const [, diaHasta, mesHasta] = textoFecha(partesDeFecha(hasta)).split(' ')
  if (anio(desde) !== anio(hasta))
    return `${diaDesde} ${mesDesde} ${anio(desde)} – ${diaHasta} ${mesHasta} ${anio(hasta)}`
  if (mesDesde !== mesHasta) return `${diaDesde} ${mesDesde} – ${diaHasta} ${mesHasta}`
  return `${diaDesde} – ${diaHasta} ${mesHasta}`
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
  /** Con `ahora`, un día pasado no tiene huecos y en el de hoy arrancan desde la hora actual, redondeada hacia arriba. */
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
    // Sube al próximo múltiplo de 15: a las 12:19, el primer hueco es de las 12:30.
    desde = Math.ceil(minutoEnDia(ahora.toISOString(), fecha, zona) / PASO_HORARIOS_MIN) * PASO_HORARIOS_MIN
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

/** Si el bloqueo toma el día entero (los de varios días, en los del medio). */
export const bloqueadoTodoElDia = (bloqueo: BloqueoDia, fecha: string, zona: string) =>
  minutoEnDia(bloqueo.inicio, fecha, zona) === 0 && minutoEnDia(bloqueo.fin, fecha, zona) === MINUTOS_DIA

/** Cómo se lee un bloqueo dentro de un día: "Todo el día" o "14:00 a 18:00". */
export function textoBloqueoEnDia(bloqueo: BloqueoDia, fecha: string, zona: string) {
  const inicio = minutoEnDia(bloqueo.inicio, fecha, zona)
  const fin = minutoEnDia(bloqueo.fin, fecha, zona)
  if (bloqueadoTodoElDia(bloqueo, fecha, zona)) return 'Todo el día'
  // Un bloqueo que termina a las 00:00 del día siguiente se lee "hasta las 24:00" como "hasta el final del día".
  return fin === MINUTOS_DIA ? `Desde las ${aHora(inicio)}` : `${aHora(inicio)} a ${aHora(fin)}`
}

export type AccionDisponible = 'completar' | 'ausente' | 'revertir' | 'cancelar'

type TurnoAcciones = Pick<
  TurnoAgendaResponse,
  'estado' | 'inicio' | 'fin' | 'puedeMarcarAusente' | 'ausenteHasta'
>

const termino = (turno: Pick<TurnoAgendaResponse, 'fin'>, ahora: Date) =>
  Date.parse(turno.fin) <= ahora.getTime()

/** Si todavía no pasó `ausenteHasta` (el plazo de 7 días para marcar "no vino" o deshacerlo). */
const dentroDelPlazo = (turno: Pick<TurnoAgendaResponse, 'ausenteHasta'>, ahora: Date) =>
  turno.ausenteHasta === null || Date.parse(turno.ausenteHasta) > ahora.getTime()

/**
 * Lo que se puede hacer con el turno, según las reglas del backend (los confirmados que terminan pasan solos a
 * COMPLETADO):
 * - confirmado que no empezó: cancelar;
 * - en curso: completar (solo acá) o "no vino";
 * - ya terminado (completado, o confirmado hasta que se relea la agenda): "no vino", si `puedeMarcarAusente`;
 * - completado antes de que termine: volver a confirmado;
 * - ausente: deshacer, dentro del plazo;
 * - cancelado: nada.
 */
export function accionesDe(turno: TurnoAcciones, ahora: Date): AccionDisponible[] {
  const ausente: AccionDisponible[] = turno.puedeMarcarAusente ? ['ausente'] : []
  switch (turno.estado) {
    case 'CONFIRMADO':
      if (Date.parse(turno.inicio) > ahora.getTime()) return ['cancelar']
      return termino(turno, ahora) ? ausente : ['completar', ...ausente]
    case 'COMPLETADO':
      return termino(turno, ahora) ? ausente : ['revertir']
    case 'AUSENTE':
      return dentroDelPlazo(turno, ahora) ? ['revertir'] : []
    case 'CANCELADO':
      return []
  }
}

/** Al deshacer un ausente que ya terminó, el backend lo deja COMPLETADO (con su cobro); si no, CONFIRMADO. */
export const revertirDejaCompletado = (turno: Pick<TurnoAgendaResponse, 'estado' | 'fin'>, ahora: Date) =>
  turno.estado === 'AUSENTE' && termino(turno, ahora)

/** Un confirmado que ya empezó y todavía no terminó. */
export const estaEnCurso = (turno: Pick<TurnoAgendaResponse, 'estado' | 'inicio' | 'fin'>, ahora: Date) =>
  turno.estado === 'CONFIRMADO' &&
  Date.parse(turno.inicio) <= ahora.getTime() &&
  Date.parse(turno.fin) > ahora.getTime()

/** Chip de un turno en la lista del día (da también el color de la barra). En el detalle se usa estadoDe. */
export function estadoEnAgenda(
  turno: Pick<TurnoAgendaResponse, 'estado' | 'inicio' | 'fin'>,
  ahora: Date,
): { texto: string; variante: ChipVariant } {
  switch (turno.estado) {
    case 'COMPLETADO':
      return { texto: 'Completado', variante: 'disponible' }
    case 'AUSENTE':
      return { texto: 'No vino', variante: 'aviso' }
    case 'CANCELADO':
      return { texto: 'Cancelado', variante: 'aviso' }
    case 'CONFIRMADO':
      if (estaEnCurso(turno, ahora)) return { texto: 'En curso', variante: 'oro' }
      // Ya terminó: el backend lo pasa solo a COMPLETADO y así viene cuando se relee la agenda.
      if (termino(turno, ahora)) return { texto: 'Completado', variante: 'disponible' }
      return { texto: 'Próximo', variante: 'neutro' }
  }
}

/** Chip del detalle: como estadoDe, pero un confirmado que ya terminó se ve completado (como en la fila). */
export function estadoEnDetalle(
  turno: Pick<TurnoAgendaResponse, 'estado' | 'canceladoPor' | 'fin'>,
  ahora: Date,
) {
  if (turno.estado === 'CONFIRMADO' && termino(turno, ahora))
    return estadoDe({ ...turno, estado: 'COMPLETADO' })
  return estadoDe(turno)
}

/** Texto y color del chip de estado en el detalle. */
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

/** Quién canceló el turno, para su fila en la agenda. null si no está cancelado o el backend no lo dice. */
export function textoQuienCancelo(turno: Pick<TurnoAgendaResponse, 'estado' | 'canceladoPor'>) {
  if (turno.estado !== 'CANCELADO' || !turno.canceladoPor) return null
  return turno.canceladoPor === 'CLIENTE' ? 'Canceló el cliente' : 'Cancelaste vos'
}

export const contarCancelados = (turnos: TurnoAgendaResponse[]) =>
  turnos.filter((turno) => turno.estado === 'CANCELADO').length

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

const primerNombre = (turno: Pick<TurnoAgendaResponse, 'cliente'>) =>
  turno.cliente.nombre.trim().split(/\s+/)[0]

/** Mensaje armado para escribirle al cliente por su turno. */
export function mensajeWhatsApp(turno: TurnoAgendaResponse, nombreBarberia: string, zona: string) {
  const p = partesEnZona(turno.inicio, zona)
  return `Hola ${primerNombre(turno)}, te escribo de ${nombreBarberia} por tu turno del ${textoFecha(p)} a las ${p.hora}.`
}

/** Si tiene sentido recordarle el turno al cliente: confirmado y sin empezar. */
export const puedeRecordar = (turno: Pick<TurnoAgendaResponse, 'estado' | 'inicio'>, ahora: Date) =>
  turno.estado === 'CONFIRMADO' && Date.parse(turno.inicio) > ahora.getTime()

/** "de hoy", "de mañana" o "del jueves 31 de diciembre". */
function delDia(fecha: string, hoy: string) {
  if (fecha === hoy) return 'de hoy'
  if (fecha === sumarDias(hoy, 1)) return 'de mañana'
  return `del ${textoFechaLarga(fecha).toLowerCase()}`
}

/** Mensaje del recordatorio. Hoy y mañana son los de la barbería, no los del dispositivo. */
export function mensajeRecordatorio(
  turno: TurnoAgendaResponse,
  nombreBarberia: string,
  zona: string,
  ahora: Date,
) {
  const p = partesEnZona(turno.inicio, zona)
  const dia = delDia(p.fecha, partesEnZona(ahora, zona).fecha)
  return `Hola ${primerNombre(turno)}, te recuerdo tu turno ${dia} a las ${p.hora} en ${nombreBarberia} (${turno.servicio.nombre}). ¡Te esperamos!`
}

/**
 * Después de un error al cambiar el estado, si conviene cerrar el detalle: el turno ya no está como se veía
 * (ESTADO_INVALIDO, NO_CANCELABLE), pasó el plazo para cambiarlo (FUERA_DE_PLAZO) o ya no existe (404). La agenda se
 * relee igual.
 */
export function cierraDetalle(error: ApiError) {
  return (
    error.status === 404 ||
    error.codigo === 'ESTADO_INVALIDO' ||
    error.codigo === 'NO_CANCELABLE' ||
    error.codigo === 'FUERA_DE_PLAZO'
  )
}

export const MENSAJE_FUERA_DE_PLAZO = 'Pasaron más de 7 días desde el turno: ya no se puede cambiar.'
export const MENSAJE_ESTADO_INVALIDO =
  'Este turno cambió mientras lo mirabas. Fijate cómo quedó en la agenda.'

/** Texto del error al cambiar el estado de un turno: se decide por `codigo`; si no es uno conocido, el `detail`. */
export function mensajeErrorTurno(error: ApiError) {
  switch (error.codigo) {
    case 'FUERA_DE_PLAZO':
      return MENSAJE_FUERA_DE_PLAZO
    case 'ESTADO_INVALIDO':
      return MENSAJE_ESTADO_INVALIDO
    default:
      return error.detail
  }
}
