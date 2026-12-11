import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  ActualizarBarberiaRequest,
  ActualizarServicioRequest,
  BarberiaResponse,
  CargarTurnoRequest,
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
  /** Prefijo de la agenda (cada consulta le suma desde, hasta e incluirCancelados). */
  agenda: ['agenda'] as const,
  /** Prefijo de las estadísticas: cambian al completar, marcar ausente, revertir o cancelar un turno. */
  estadisticas: ['estadisticas'] as const,
  /** Prefijo de las fichas de clientes (lista, búsqueda, ficha): cambian al cargar un turno con cliente nuevo. */
  clientes: ['clientes'] as const,
}

/** Desde cuántos caracteres busca el backend (`q` más corto es 400). */
export const BUSQUEDA_MIN = 2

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

/** Agenda de [desde, hasta] (fechas locales de la barbería, inclusive). */
export function useAgenda(desde: string, hasta: string, incluirCancelados: boolean) {
  return useQuery({
    queryKey: [...CLAVES.agenda, desde, hasta, incluirCancelados],
    queryFn: () => barberoApi.verAgenda(desde, hasta, incluirCancelados),
  })
}

/**
 * Fichas por nombre o teléfono. `q` ya viene recortado y con debounce; con menos de 2 caracteres no pide nada.
 * Mientras llega la búsqueda nueva, sigue mostrando la anterior.
 */
export function useBuscarClientes(q: string) {
  return useQuery({
    queryKey: [...CLAVES.clientes, 'buscar', q],
    queryFn: () => barberoApi.buscarClientes(q),
    enabled: q.length >= BUSQUEDA_MIN,
    placeholderData: keepPreviousData,
  })
}

/** Carga un turno a mano: al terminar, la agenda, las estadísticas y los clientes ya están invalidados. */
export function useCargarTurno() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (datos: CargarTurnoRequest) => barberoApi.cargarTurno(datos),
    onSuccess: () => {
      // Sin await: la pantalla vuelve a la agenda, que ya se encarga de releer.
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: CLAVES.agenda }),
        queryClient.invalidateQueries({ queryKey: CLAVES.estadisticas }),
        queryClient.invalidateQueries({ queryKey: CLAVES.clientes }),
      ])
    },
  })
}

export type AccionTurno = 'completar' | 'ausente' | 'revertir' | 'cancelar'

const PEDIDO_ACCION: Record<AccionTurno, (id: number) => Promise<unknown>> = {
  completar: barberoApi.completarTurno,
  ausente: barberoApi.marcarAusente,
  revertir: barberoApi.revertirTurno,
  cancelar: barberoApi.cancelarTurno,
}

/**
 * Cambia el estado de un turno. Relee la agenda y las estadísticas también si falla: un 409 suele ser porque el turno
 * cambió en otra pestaña, y así la agenda muestra el estado real.
 */
export function useCambiarEstadoTurno() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, accion }: { id: number; accion: AccionTurno }): Promise<void> => {
      await PEDIDO_ACCION[accion](id)
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: CLAVES.agenda }),
        queryClient.invalidateQueries({ queryKey: CLAVES.estadisticas }),
      ]),
  })
}
