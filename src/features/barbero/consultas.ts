import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type {
  ActualizarBarberiaRequest,
  ActualizarClienteRequest,
  ActualizarGastoFijoRequest,
  ActualizarGastoRequest,
  ActualizarProveedorRequest,
  ActualizarServicioRequest,
  BarberiaResponse,
  CargarTurnoRequest,
  CategoriaGastoRequest,
  CrearBloqueoRequest,
  CrearClienteRequest,
  CrearGastoFijoRequest,
  CrearGastoRequest,
  CrearProveedorRequest,
  CrearServicioRequest,
  FichaClienteResponse,
  FranjaHoraria,
  PaginaResponse,
  RegistrarPagoFijoRequest,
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
  /**
   * Prefijo de todo lo de gastos: listas por rango (`'lista'`), categorías (`'categorias'`), fijos del mes
   * (`'fijos'`) y proveedores (`'proveedores'`, con su historial). Una mutación de cualquiera relee todo.
   */
  gastos: ['gastos'] as const,
  /**
   * Plan, estado y días restantes de la suscripción (Mi plan, Elegir plan y el aviso de Inicio). También es el
   * prefijo de los planes para elegir (`'planes'`).
   */
  suscripcion: ['suscripcion'] as const,
}

/** Desde cuántos caracteres busca el backend (`q` más corto es 400). */
export const BUSQUEDA_MIN = 2

/** Con `pedir: false` no manda el pedido: muestra lo que haya en la caché, si otra pantalla ya lo cargó. */
type OpcionesConsulta = { pedir?: boolean }

/** Datos y reglas de la barbería del barbero logueado. */
export function useBarberia({ pedir = true }: OpcionesConsulta = {}) {
  return useQuery({ queryKey: CLAVES.barberia, queryFn: barberoApi.obtenerBarberia, enabled: pedir })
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

/** Número de la página que sigue, o undefined si era la última. */
const paginaSiguiente = (ultima: PaginaResponse<unknown>) =>
  ultima.pagina + 1 < ultima.totalPaginas ? ultima.pagina + 1 : undefined

/** Listado de fichas por nombre, de a páginas ("Ver más"). Con `activos` false, las dadas de baja. */
export function useClientes(activos: boolean) {
  return useInfiniteQuery({
    queryKey: [...CLAVES.clientes, 'lista', activos],
    queryFn: ({ pageParam }) => barberoApi.listarClientes(activos, pageParam),
    initialPageParam: 0,
    getNextPageParam: paginaSiguiente,
  })
}

const claveFicha = (id: number) => [...CLAVES.clientes, 'ficha', id] as const

/** La ficha de un cliente con su resumen. 404 si no existe o es de otra barbería. */
export function useFichaCliente(id: number | null) {
  return useQuery({
    queryKey: claveFicha(id ?? 0),
    queryFn: () => barberoApi.obtenerCliente(id ?? 0),
    enabled: id !== null,
  })
}

/** Turnos de la ficha (todos los estados), del más nuevo al más viejo, de a páginas. */
export function useHistorialCliente(id: number) {
  return useInfiniteQuery({
    queryKey: [...CLAVES.clientes, 'historial', id],
    queryFn: ({ pageParam }) => barberoApi.historialCliente(id, pageParam),
    initialPageParam: 0,
    getNextPageParam: paginaSiguiente,
  })
}

/**
 * Después de cambiar una ficha: deja la respuesta en la caché y relee todo lo de clientes (lista, búsqueda, ficha e
 * historial), sin esperar.
 */
function useFichaGuardada() {
  const queryClient = useQueryClient()
  return (ficha?: FichaClienteResponse) => {
    if (ficha) queryClient.setQueryData(claveFicha(ficha.id), ficha)
    void queryClient.invalidateQueries({ queryKey: CLAVES.clientes })
  }
}

export function useCrearCliente() {
  const guardada = useFichaGuardada()
  return useMutation({
    mutationFn: (datos: CrearClienteRequest) => barberoApi.crearCliente(datos),
    onSuccess: guardada,
  })
}

/** PATCH de la ficha (datos o notas). */
export function useActualizarCliente() {
  const guardada = useFichaGuardada()
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ActualizarClienteRequest }) =>
      barberoApi.actualizarCliente(id, datos),
    onSuccess: guardada,
  })
}

/** Baja lógica de la ficha. */
export function useDarDeBajaCliente() {
  const guardada = useFichaGuardada()
  return useMutation({
    mutationFn: (id: number) => barberoApi.darDeBajaCliente(id),
    onSuccess: () => guardada(),
  })
}

export function useReactivarCliente() {
  const guardada = useFichaGuardada()
  return useMutation({
    mutationFn: (id: number) => barberoApi.reactivarCliente(id),
    onSuccess: guardada,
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

/** Gastos (variables y fijos pagados) de [desde, hasta], fechas locales de la barbería. */
export function useGastos(desde: string, hasta: string) {
  return useQuery({
    queryKey: [...CLAVES.gastos, 'lista', desde, hasta],
    queryFn: () => barberoApi.listarGastos(desde, hasta),
  })
}

/** Categorías de gasto de la barbería, por nombre. */
export function useCategoriasGasto() {
  return useQuery({ queryKey: [...CLAVES.gastos, 'categorias'], queryFn: barberoApi.listarCategoriasGasto })
}

/**
 * Relee todo lo de gastos (listas, categorías, fijos y proveedores: renombrar uno cambia los gastos que lo muestran)
 * y las estadísticas, que suman los gastos del mes.
 */
function useInvalidarGastos() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: CLAVES.gastos }),
      queryClient.invalidateQueries({ queryKey: CLAVES.estadisticas }),
    ])
}

/**
 * Alta de un gasto variable. Sin esperar la relectura: la pantalla muestra el gasto registrado con la respuesta.
 * Relee también si falla (un 404 de categoría: alguien la borró).
 */
export function useCrearGasto() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: (datos: CrearGastoRequest) => barberoApi.crearGasto(datos),
    onSettled: () => void invalidar(),
  })
}

/** Al terminar, la lista ya está releída (como con los servicios); también si falla, por un 404. */
export function useActualizarGasto() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ActualizarGastoRequest }) =>
      barberoApi.actualizarGasto(id, datos),
    onSettled: invalidar,
  })
}

/** Relee también si falla (ej. 404 porque ya lo habían borrado en otra pestaña). */
export function useBorrarGasto() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: (id: number) => barberoApi.borrarGasto(id),
    onSettled: invalidar,
  })
}

export function useCrearCategoriaGasto() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: (datos: CategoriaGastoRequest) => barberoApi.crearCategoriaGasto(datos),
    onSuccess: invalidar,
  })
}

export function useRenombrarCategoriaGasto() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: CategoriaGastoRequest }) =>
      barberoApi.renombrarCategoriaGasto(id, datos),
    onSuccess: invalidar,
  })
}

/** Relee también si falla (409 porque tiene gastos, 404 porque ya no existe). */
export function useBorrarCategoriaGasto() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: (id: number) => barberoApi.borrarCategoriaGasto(id),
    onSettled: invalidar,
  })
}

/** Gastos fijos del mes actual, con su estado y los totales. */
export function useFijosDelMes() {
  return useQuery({ queryKey: [...CLAVES.gastos, 'fijos', 'mes'], queryFn: barberoApi.fijosDelMes })
}

/** Gastos fijos de un mes cualquiera (`mes` de 1 a 12): las mutaciones de gastos lo releen por el prefijo. */
export function useFijosDeMes(anio: number, mes: number) {
  return useQuery({
    queryKey: [...CLAVES.gastos, 'fijos', anio, mes],
    queryFn: () => barberoApi.fijosDeMes(anio, mes),
  })
}

/** Resumen de hoy: lo invalidan los cambios de estado y la carga de turnos (prefijo `estadisticas`). */
export function useEstadisticasHoy() {
  return useQuery({ queryKey: [...CLAVES.estadisticas, 'hoy'], queryFn: barberoApi.estadisticasHoy })
}

/** Estadísticas de un mes (`mes` de 1 a 12). Las invalidan los turnos y los gastos (prefijo `estadisticas`). */
export function useEstadisticasMes(anio: number, mes: number) {
  return useQuery({
    queryKey: [...CLAVES.estadisticas, 'mes', anio, mes],
    queryFn: () => barberoApi.estadisticasMes(anio, mes),
  })
}

export function useCrearGastoFijo() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: (datos: CrearGastoFijoRequest) => barberoApi.crearGastoFijo(datos),
    onSuccess: () => void invalidar(),
  })
}

/** Relee también si falla (404: lo dieron de baja en otra pestaña). */
export function useActualizarGastoFijo() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ActualizarGastoFijoRequest }) =>
      barberoApi.actualizarGastoFijo(id, datos),
    onSettled: invalidar,
  })
}

export function useBajaGastoFijo() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: (id: number) => barberoApi.bajaGastoFijo(id),
    onSettled: invalidar,
  })
}

/** Relee también si falla: con un 409 (ya estaba pagado) la lista pasa a mostrarlo pagado. */
export function useRegistrarPagoFijo() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: RegistrarPagoFijoRequest }) =>
      barberoApi.registrarPagoFijo(id, datos),
    onSettled: invalidar,
  })
}

export function useDeshacerPagoFijo() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: ({ id, gastoId }: { id: number; gastoId: number }) =>
      barberoApi.deshacerPagoFijo(id, gastoId),
    onSettled: invalidar,
  })
}

/** Proveedores: sin inactivos para elegir en un gasto; con inactivos para administrarlos. */
export function useProveedores(incluirInactivos: boolean) {
  return useQuery({
    queryKey: [...CLAVES.gastos, 'proveedores', incluirInactivos],
    queryFn: () => barberoApi.listarProveedores(incluirInactivos),
  })
}

/** Compras a un proveedor (todo el historial). */
export function useHistorialProveedor(id: number) {
  return useQuery({
    queryKey: [...CLAVES.gastos, 'proveedores', 'historial', id],
    queryFn: () => barberoApi.historialProveedor(id),
  })
}

export function useCrearProveedor() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: (datos: CrearProveedorRequest) => barberoApi.crearProveedor(datos),
    onSuccess: () => void invalidar(),
  })
}

/** Relee también si falla (404: ya no existe). */
export function useActualizarProveedor() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ActualizarProveedorRequest }) =>
      barberoApi.actualizarProveedor(id, datos),
    onSettled: invalidar,
  })
}

export function useBajaProveedor() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: (id: number) => barberoApi.bajaProveedor(id),
    onSettled: invalidar,
  })
}

export function useReactivarProveedor() {
  const invalidar = useInvalidarGastos()
  return useMutation({
    mutationFn: (id: number) => barberoApi.reactivarProveedor(id),
    onSettled: invalidar,
  })
}

/** Suscripción de la barbería del token: anda aunque esté vencida (no la corta el 402). */
export function useSuscripcion({ pedir = true }: OpcionesConsulta = {}) {
  return useQuery({ queryKey: CLAVES.suscripcion, queryFn: barberoApi.obtenerSuscripcion, enabled: pedir })
}

/** Planes que se pueden contratar, con su precio y lo que incluyen. */
export function usePlanes() {
  return useQuery({ queryKey: [...CLAVES.suscripcion, 'planes'], queryFn: barberoApi.listarPlanes })
}
