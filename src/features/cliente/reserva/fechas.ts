// Fechas y horas de la reserva, siempre en la zona de la barbería (nunca la del navegador).
import { partesEnZona, sumarDias } from '../../../lib/fechasEnZona'
import { ZONA_POR_DEFECTO } from '../../../lib/zonasHorarias'

/** Zona de la barbería, o Buenos Aires si no vino. */
export function zonaDe(barberia: { zonaHoraria?: string | null } | undefined): string {
  return barberia?.zonaHoraria || ZONA_POR_DEFECTO
}

/** "YYYY-MM-DD" de hoy en la zona. */
export function hoyEnZona(zona: string, ahora: Date = new Date()): string {
  return partesEnZona(ahora, zona).fecha
}

/** "HH:mm" de un instante en la zona. */
export function horaEnZona(instante: string, zona: string): string {
  return partesEnZona(instante, zona).hora
}

// Una fecha "YYYY-MM-DD" es un día de calendario: se formatea como medianoche UTC en UTC, así no la mueve ninguna zona.
const comoDiaUtc = (fecha: string) => new Date(`${fecha}T00:00:00Z`)
const NOMBRE_DIA = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', weekday: 'long' })
const DIA_CORTO = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', weekday: 'short' })
const MES_CORTO = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', month: 'short' })
const MES = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', month: 'long' })

const capitalizar = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

/** "jueves" para una fecha "YYYY-MM-DD". */
export function nombreDia(fecha: string): string {
  return NOMBRE_DIA.format(comoDiaUtc(fecha))
}

/** Para la tira de días: { corto: "jue", numero: 23 }. */
export function etiquetaDia(fecha: string): { corto: string; numero: number } {
  return { corto: DIA_CORTO.format(comoDiaUtc(fecha)).replace('.', ''), numero: Number(fecha.slice(8, 10)) }
}

/** "Jueves 23". */
export function textoDia(fecha: string): string {
  return `${capitalizar(nombreDia(fecha))} ${Number(fecha.slice(8, 10))}`
}

/** "Jueves 23 · 17:00" de un instante, en la zona. */
export function textoDiaYHora(instante: string, zona: string): string {
  const { fecha, hora } = partesEnZona(instante, zona)
  return `${textoDia(fecha)} · ${hora}`
}

/** "Jueves 23 de diciembre · 17:00" de un instante, en la zona. */
export function textoFechaLarga(instante: string, zona: string): string {
  const { fecha, hora } = partesEnZona(instante, zona)
  return `${textoDia(fecha)} de ${MES.format(comoDiaUtc(fecha))} · ${hora}`
}

// Instantes de un turno. El backend los manda con el offset de la barbería ("2026-12-17T17:00:00-03:00"): la fecha y
// la hora escritas ya son las de la barbería, sin pedir su zona. Si llegara uno en UTC ("Z"), se usa Buenos Aires.
const CON_OFFSET = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?([+-])(\d{2}):(\d{2})$/
const OFFSET_POR_DEFECTO = -180

/** Fecha, hora y offset (en minutos, Argentina: -180) de un instante de un turno, en la hora de la barbería. */
export function partesDelTurno(iso: string): { fecha: string; hora: string; offsetMin: number } {
  const m = CON_OFFSET.exec(iso)
  if (!m) {
    const { fecha, hora } = partesEnZona(iso, ZONA_POR_DEFECTO)
    return { fecha, hora, offsetMin: OFFSET_POR_DEFECTO }
  }
  const signo = m[3] === '-' ? -1 : 1
  return { fecha: m[1], hora: m[2], offsetMin: signo * (Number(m[4]) * 60 + Number(m[5])) }
}

/** "YYYY-MM-DD" de hoy con ese offset (no depende de la zona del navegador). */
export function hoyConOffset(offsetMin: number, ahora: Date = new Date()): string {
  return new Date(ahora.getTime() + offsetMin * 60_000).toISOString().slice(0, 10)
}

/** "Hoy" o "Mañana" si el turno cae en uno de esos días (en la hora de la barbería); si no, null. */
export function etiquetaRelativa(iso: string, ahora: Date = new Date()): 'Hoy' | 'Mañana' | null {
  const { fecha, offsetMin } = partesDelTurno(iso)
  const hoy = hoyConOffset(offsetMin, ahora)
  if (fecha === hoy) return 'Hoy'
  if (fecha === sumarDias(hoy, 1)) return 'Mañana'
  return null
}

/** "Jueves 17 · 17:00" de un turno. */
export function textoTurno(iso: string): string {
  const { fecha, hora } = partesDelTurno(iso)
  return `${textoDia(fecha)} · ${hora}`
}

/** "Jueves 17 de diciembre · 17:00" de un turno. */
export function textoTurnoLargo(iso: string): string {
  const { fecha, hora } = partesDelTurno(iso)
  return `${textoDia(fecha)} de ${MES.format(comoDiaUtc(fecha))} · ${hora}`
}

/** Para el historial: { dia: 17, mes: "dic" }. */
export function diaYMes(iso: string): { dia: number; mes: string } {
  const { fecha } = partesDelTurno(iso)
  return { dia: Number(fecha.slice(8, 10)), mes: MES_CORTO.format(comoDiaUtc(fecha)).replace('.', '') }
}

/** "Jueves 17 dic · 17:00" de un turno. */
export function textoTurnoConMes(iso: string): string {
  const { fecha, hora } = partesDelTurno(iso)
  return `${textoDia(fecha)} ${diaYMes(iso).mes} · ${hora}`
}

/** "Hoy", "Mañana" o "En 5 días", contando días de calendario en la hora de la barbería. */
export function cuantoFalta(iso: string, ahora: Date = new Date()): string {
  const relativa = etiquetaRelativa(iso, ahora)
  if (relativa) return relativa
  const { fecha, offsetMin } = partesDelTurno(iso)
  const dias =
    (comoDiaUtc(fecha).getTime() - comoDiaUtc(hoyConOffset(offsetMin, ahora)).getTime()) / 86_400_000
  return dias > 0 ? `En ${dias} días` : ''
}

/** Para el medio de una frase: "hoy a las 17:00", "mañana a las 17:00" o "el jueves 17 a las 17:00". */
export function cuandoEs(iso: string, ahora: Date = new Date()): string {
  const { fecha, hora } = partesDelTurno(iso)
  const dia = etiquetaRelativa(iso, ahora)?.toLowerCase() ?? `el ${textoDia(fecha).toLowerCase()}`
  return `${dia} a las ${hora}`
}

/** "20 h" o "20:30 h". */
export function horaCorta(hora: string): string {
  const [h, m] = hora.split(':')
  return m === '00' ? `${Number(h)} h` : `${Number(h)}:${m} h`
}

export type Momento = 'manana' | 'tarde' | 'noche'

const MOMENTOS: { momento: Momento; titulo: string; desde: string }[] = [
  { momento: 'manana', titulo: 'Mañana', desde: '00:00' },
  { momento: 'tarde', titulo: 'Tarde', desde: '12:00' },
  { momento: 'noche', titulo: 'Noche', desde: '19:00' },
]

/** Mañana antes de las 12, tarde de 12 a 19 y noche desde las 19 (hora de la barbería). */
export function momentoDe(hora: string): Momento {
  let actual: Momento = 'manana'
  for (const m of MOMENTOS) if (hora >= m.desde) actual = m.momento
  return actual
}

export type HorarioLibre = { instante: string; hora: string }

/** Horarios agrupados en Mañana, Tarde y Noche, sin los grupos vacíos. Respeta el orden en que vinieron. */
export function agruparPorMomento(
  horarios: string[],
  zona: string,
): { momento: Momento; titulo: string; horarios: HorarioLibre[] }[] {
  return MOMENTOS.map(({ momento, titulo }) => ({
    momento,
    titulo,
    horarios: horarios
      .map((instante) => ({ instante, hora: horaEnZona(instante, zona) }))
      .filter((h) => momentoDe(h.hora) === momento),
  })).filter((g) => g.horarios.length > 0)
}
