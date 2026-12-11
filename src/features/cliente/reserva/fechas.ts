// Fechas y horas de la reserva, siempre en la zona de la barbería (nunca la del navegador).
import { partesEnZona } from '../../barbero/fechasEnZona'
import { ZONA_POR_DEFECTO } from '../../barbero/zonasHorarias'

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
