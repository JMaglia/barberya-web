import type { FranjaHoraria } from '../../../api/types'
import { partesEnZona } from '../../barbero/fechasEnZona'
import { horaCorta } from './fechas'

export type EstadoApertura =
  | { abierto: true; cierra: string }
  | { abierto: false; abre: { cuando: 'hoy' | 'mañana' | number; hora: string } }

const minutos = (hora: string) => {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

/** Franjas de un día ordenadas y unidas si se solapan o se tocan (ej. dos barberos con horarios distintos). */
function franjasDelDia(franjas: FranjaHoraria[], diaSemana: number) {
  const delDia = franjas
    .filter((f) => f.diaSemana === diaSemana)
    .map((f) => ({ inicio: f.horaInicio, fin: f.horaFin }))
    .sort((a, b) => minutos(a.inicio) - minutos(b.inicio))
  const unidas: { inicio: string; fin: string }[] = []
  for (const f of delDia) {
    const ultima = unidas.at(-1)
    if (ultima && minutos(f.inicio) <= minutos(ultima.fin)) {
      if (minutos(f.fin) > minutos(ultima.fin)) ultima.fin = f.fin
    } else {
      unidas.push({ ...f })
    }
  }
  return unidas
}

/**
 * Si la barbería está abierta ahora (y a qué hora cierra) o cuándo abre, con la hora de pared de su zona.
 * null si no tiene horarios cargados. `cuando` es "hoy", "mañana" o el día de la semana (0 = domingo).
 */
export function estadoApertura(franjas: FranjaHoraria[], ahora: Date, zona: string): EstadoApertura | null {
  if (franjas.length === 0) return null
  const { hora, diaSemana } = partesEnZona(ahora, zona)
  const ahoraMin = minutos(hora)

  const hoy = franjasDelDia(franjas, diaSemana)
  const abierta = hoy.find((f) => minutos(f.inicio) <= ahoraMin && ahoraMin < minutos(f.fin))
  if (abierta) return { abierto: true, cierra: horaCorta(abierta.fin) }

  const mas = hoy.find((f) => minutos(f.inicio) > ahoraMin)
  if (mas) return { abierto: false, abre: { cuando: 'hoy', hora: horaCorta(mas.inicio) } }

  for (let d = 1; d <= 7; d++) {
    const dia = (diaSemana + d) % 7
    const primera = franjasDelDia(franjas, dia)[0]
    if (primera) {
      return { abierto: false, abre: { cuando: d === 1 ? 'mañana' : dia, hora: horaCorta(primera.inicio) } }
    }
  }
  return null
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

/** "Abierto · cierra 20 h", "Cerrado · abre mañana 10 h" o "Cerrado · abre el lunes 10 h". */
export function textoApertura(estado: EstadoApertura): string {
  if (estado.abierto) return `Abierto · cierra ${estado.cierra}`
  const { cuando, hora } = estado.abre
  const dia = typeof cuando === 'number' ? `el ${DIAS[cuando]}` : cuando
  return `Cerrado · abre ${dia} ${hora}`
}
