import type { MiTurnoResponse, TurnoClienteResponse } from '../../../api/types'
import { esSlugReservado } from '../../../routes/slugsReservados'
import { cuandoEs } from '../reserva/fechas'

/** Link para reservar de nuevo el mismo servicio. Si ya no existe o no está activo, la reserva cae al paso 1. */
export function rutaRepetir(slug: string, servicioId: number): string {
  return `/${slug}/reservar?servicio=${servicioId}`
}

/**
 * Si todavía se puede cancelar: lo que dice el backend (`puedeCancelar`, o CONFIRMADO para un turno recién
 * reservado) y que el plazo no haya vencido con la pantalla abierta.
 */
export function sePuedeCancelar(turno: TurnoClienteResponse | MiTurnoResponse, ahora: number): boolean {
  const segunBack = 'puedeCancelar' in turno ? turno.puedeCancelar : turno.estado === 'CONFIRMADO'
  return segunBack && ahora < Date.parse(turno.cancelableHasta)
}

export type BarberiaVisitada = {
  slug: string
  nombre: string
  visitas: number
  ultimoServicio: { id: number; nombre: string }
}

/**
 * Barberías donde el cliente se atendió (solo turnos COMPLETADO), con la cantidad de visitas y el último servicio.
 * `pasados` viene del más nuevo al más viejo: el primero de cada barbería es su última visita, y el orden del
 * resultado es el de la visita más reciente.
 */
export function agruparPorBarberia(pasados: MiTurnoResponse[]): BarberiaVisitada[] {
  const porSlug = new Map<string, BarberiaVisitada>()
  for (const t of pasados) {
    if (t.estado !== 'COMPLETADO') continue
    const existente = porSlug.get(t.barberia.slug)
    if (existente) {
      existente.visitas++
    } else {
      porSlug.set(t.barberia.slug, {
        slug: t.barberia.slug,
        nombre: t.barberia.nombre,
        visitas: 1,
        ultimoServicio: { id: t.servicioId, nombre: t.servicio.nombre },
      })
    }
  }
  return [...porSlug.values()]
}

/** Título de Mis turnos según el caso: con uno o más turnos, sin turnos pero con historial, o cuenta nueva. */
export function tituloMisTurnos(
  proximos: MiTurnoResponse[],
  pasados: MiTurnoResponse[],
  ahora: Date,
): string {
  if (proximos.length > 1) return `Tenés ${proximos.length} turnos`
  if (proximos.length === 1) return `Te esperan ${cuandoEs(proximos[0].inicio, ahora)}`
  if (pasados.some((t) => t.estado === 'COMPLETADO')) return '¿Cuándo te cortás de nuevo?'
  // Reservó alguna vez, pero canceló o no fue.
  if (pasados.length > 0) return '¿Cuándo te cortás?'
  return 'Reservá tu primer turno'
}

/** "Barbería Don Ramón" → "DR". Saltea la palabra genérica del principio si hay algo más. */
export function inicialesDe(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/).filter(Boolean)
  const propias =
    palabras.length > 1 && /^(barber[ií]a|peluquer[ií]a)$/i.test(palabras[0]) ? palabras.slice(1) : palabras
  return propias
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

/**
 * Slug de lo que pegó el cliente: el link entero ("https://barberya.com.ar/don-ramon?x=1"), sin protocolo, o solo
 * "don-ramon". null si no es de BarberYA o no puede ser el link de una barbería.
 */
export function slugDesdeLink(texto: string): string | null {
  const [host, ...resto] = texto
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/[?#].*$/, '')
    .split('/')
  const esHost = /[.:]/.test(host)
  if (esHost && host !== window.location.host && !/(^|\.)barberya\./.test(host)) return null
  const slug = esHost ? (resto[0] ?? '') : host
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && !esSlugReservado(slug) ? slug : null
}
