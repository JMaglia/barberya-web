import type { MiTurnoResponse, TurnoClienteResponse } from '../../../api/types'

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
