import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  ActualizarBarberiaRequest,
  ActualizarServicioRequest,
  BarberiaResponse,
  CrearBloqueoRequest,
  CrearServicioRequest,
  FranjaHoraria,
} from '../../api/types'
import { barberoApi } from './api'

/** Claves de TanStack Query del panel del barbero. */
export const CLAVES = {
  barberia: ['barberia'] as const,
  /** Todos los servicios (activos e inactivos). */
  servicios: ['servicios'] as const,
  /** Semana del barbero. */
  horarios: ['horarios'] as const,
  /** Prefijo de los bloqueos (cada consulta le suma su rango). */
  bloqueos: ['bloqueos'] as const,
}

/** Datos y reglas de la barbería del barbero logueado. */
export function useBarberia() {
  return useQuery({ queryKey: CLAVES.barberia, queryFn: barberoApi.obtenerBarberia })
}

/** PATCH de la barbería: deja la respuesta en la caché y la invalida para que la vuelvan a pedir. */
export function useActualizarBarberia() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (datos: ActualizarBarberiaRequest) => barberoApi.actualizarBarberia(datos),
    onSuccess: (barberia: BarberiaResponse) => {
      queryClient.setQueryData(CLAVES.barberia, barberia)
      // Sin await: la pantalla no espera la nueva lectura para seguir.
      void queryClient.invalidateQueries({ queryKey: CLAVES.barberia })
    },
  })
}

/** Servicios de la barbería, activos e inactivos (activos primero). */
export function useServicios() {
  return useQuery({ queryKey: CLAVES.servicios, queryFn: barberoApi.listarServicios })
}

/**
 * Las mutaciones de servicios esperan a que se vuelva a leer la lista: así, al terminar, la pantalla ya muestra el
 * estado nuevo (el Switch no vuelve un instante a su valor viejo).
 */
function useInvalidarServicios() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: CLAVES.servicios })
}

export function useCrearServicio() {
  const invalidar = useInvalidarServicios()
  return useMutation({
    mutationFn: (datos: CrearServicioRequest) => barberoApi.crearServicio(datos),
    onSuccess: invalidar,
  })
}

export function useActualizarServicio() {
  const invalidar = useInvalidarServicios()
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ActualizarServicioRequest }) =>
      barberoApi.actualizarServicio(id, datos),
    onSuccess: invalidar,
  })
}

/** Pausa (DELETE, baja lógica) o reactiva un servicio. */
export function useCambiarActivoServicio() {
  const invalidar = useInvalidarServicios()
  return useMutation({
    mutationFn: async ({ id, activo }: { id: number; activo: boolean }): Promise<void> => {
      if (activo) await barberoApi.reactivarServicio(id)
      else await barberoApi.pausarServicio(id)
    },
    onSuccess: invalidar,
  })
}

/** Franjas de la semana del barbero. */
export function useHorarios() {
  return useQuery({ queryKey: CLAVES.horarios, queryFn: barberoApi.listarHorarios })
}

/** PUT de la semana: deja la respuesta en la caché y la invalida, como el PATCH de la barbería. */
export function useGuardarHorarios() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (franjas: FranjaHoraria[]) => barberoApi.guardarHorarios(franjas),
    onSuccess: (guardadas: FranjaHoraria[]) => {
      queryClient.setQueryData(CLAVES.horarios, guardadas)
      void queryClient.invalidateQueries({ queryKey: CLAVES.horarios })
    },
  })
}

/** Bloqueos que tocan [desde, hasta). */
export function useBloqueos(desde: string, hasta: string) {
  return useQuery({
    queryKey: [...CLAVES.bloqueos, desde, hasta],
    queryFn: () => barberoApi.listarBloqueos(desde, hasta),
  })
}

/** Como con los servicios: al terminar, la lista ya está releída. */
function useInvalidarBloqueos() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: CLAVES.bloqueos })
}

export function useCrearBloqueo() {
  const invalidar = useInvalidarBloqueos()
  return useMutation({
    mutationFn: (datos: CrearBloqueoRequest) => barberoApi.crearBloqueo(datos),
    onSuccess: invalidar,
  })
}

/** Relee también si falla (ej. 404 porque ya lo habían borrado en otra pestaña). */
export function useBorrarBloqueo() {
  const invalidar = useInvalidarBloqueos()
  return useMutation({
    mutationFn: (id: number) => barberoApi.borrarBloqueo(id),
    onSettled: invalidar,
  })
}
