import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ReservarTurnoRequest, TurnoClienteResponse } from '../../api/types'
import { clienteApi } from './api'

const CINCO_MINUTOS = 5 * 60 * 1000

/** Claves de TanStack Query del lado cliente. */
export const CLAVES = {
  /** Datos públicos de la barbería. La usan la página de la barbería, la reserva y /ingresar. */
  barberiaPublica: (slug: string | null) => ['publica', slug] as const,
  serviciosPublicos: (slug: string) => ['publica', slug, 'servicios'] as const,
  horariosPublicos: (slug: string) => ['publica', slug, 'horarios'] as const,
  /** Prefijo de la disponibilidad de una barbería (cada consulta le suma servicio y rango). */
  disponibilidad: (slug: string) => ['publica', slug, 'disponibilidad'] as const,
  /** Prefijo de todos los turnos del cliente. */
  misTurnos: ['mis-turnos'] as const,
  misTurnosProximos: ['mis-turnos', 'proximos'] as const,
  misTurnosPasados: ['mis-turnos', 'pasados'] as const,
}

export const TAMANIO_PAGINA_PASADOS = 50

/** Datos públicos de la barbería. Sin reintentos: un 404 es "no existe" y se muestra enseguida. */
export function useBarberiaPublica(slug: string | null) {
  return useQuery({
    queryKey: CLAVES.barberiaPublica(slug),
    queryFn: () => clienteApi.barberiaPublica(slug ?? ''),
    enabled: slug !== null,
    staleTime: CINCO_MINUTOS,
    retry: false,
  })
}

export function useServiciosPublicos(slug: string) {
  return useQuery({
    queryKey: CLAVES.serviciosPublicos(slug),
    queryFn: () => clienteApi.servicios(slug),
    staleTime: CINCO_MINUTOS,
    retry: false,
  })
}

export function useHorariosPublicos(slug: string) {
  return useQuery({
    queryKey: CLAVES.horariosPublicos(slug),
    queryFn: () => clienteApi.horarios(slug),
    staleTime: CINCO_MINUTOS,
    retry: false,
  })
}

/** Horarios libres de un servicio entre dos fechas (inclusive). Se vuelven a pedir siempre al montar: cambian rápido. */
export function useDisponibilidad(slug: string, servicioId: number | null, desde: string, hasta: string) {
  return useQuery({
    queryKey: [...CLAVES.disponibilidad(slug), servicioId, desde, hasta],
    queryFn: () => clienteApi.disponibilidad(slug, servicioId ?? 0, desde, hasta),
    enabled: servicioId !== null,
    retry: false,
  })
}

/** Próximos turnos (hasta 50: con el tope de 4 por barbería, alcanza). */
export function useMisTurnosProximos(enabled = true) {
  return useQuery({
    queryKey: CLAVES.misTurnosProximos,
    queryFn: () => clienteApi.misTurnos('proximos'),
    enabled,
  })
}

/** Turnos pasados, de a 50 por página (el más nuevo primero). */
export function useMisTurnosPasados() {
  return useInfiniteQuery({
    queryKey: CLAVES.misTurnosPasados,
    queryFn: ({ pageParam }) => clienteApi.misTurnos('pasados', pageParam, TAMANIO_PAGINA_PASADOS),
    initialPageParam: 0,
    getNextPageParam: (ultima) => (ultima.pagina + 1 < ultima.totalPaginas ? ultima.pagina + 1 : undefined),
  })
}

/** Reserva un turno. Al terminar invalida la disponibilidad de la barbería y los turnos del cliente. */
export function useReservarTurno(slug: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (datos: ReservarTurnoRequest) => clienteApi.reservar(slug, datos),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CLAVES.disponibilidad(slug) })
      void queryClient.invalidateQueries({ queryKey: CLAVES.misTurnosProximos })
    },
  })
}

/** Cancela un turno propio y refresca los turnos del cliente (próximos y pasados). */
export function useCancelarTurno() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => clienteApi.cancelar(id),
    onSuccess: (turno: TurnoClienteResponse) => {
      void queryClient.invalidateQueries({ queryKey: CLAVES.misTurnos })
      void queryClient.invalidateQueries({ queryKey: CLAVES.disponibilidad(turno.barberia.slug) })
    },
  })
}
