import { api } from '../../api/client'
import type {
  ActualizarBarberiaRequest,
  ActualizarClienteRequest,
  ActualizarGastoFijoRequest,
  ActualizarGastoRequest,
  ActualizarProveedorRequest,
  ActualizarServicioRequest,
  AgendaResponse,
  BarberiaCreadaResponse,
  BarberiaResponse,
  BloqueoCreadoResponse,
  BloqueoResponse,
  CargarTurnoRequest,
  CategoriaGastoRequest,
  CategoriaGastoResponse,
  ClienteBusquedaResponse,
  ClienteListadoResponse,
  CrearBarberiaRequest,
  CrearBloqueoRequest,
  CrearClienteRequest,
  CrearGastoFijoRequest,
  CrearGastoRequest,
  CrearProveedorRequest,
  CrearServicioRequest,
  EstadisticasHoyResponse,
  EstadisticasMesResponse,
  FichaClienteResponse,
  FijosDelMesResponse,
  FranjaHoraria,
  GastoFijoResponse,
  GastoResponse,
  HistorialProveedorResponse,
  MensajeResponse,
  PaginaResponse,
  PlanResponse,
  ProveedorResponse,
  RecuperarRequest,
  RegistrarPagoFijoRequest,
  RegistroRequest,
  RestablecerRequest,
  ServicioResponse,
  SuscripcionResponse,
  TurnoAgendaResponse,
  TurnoCargadoResponse,
  TurnoClienteResponse,
  TurnoHistorialResponse,
  UsuarioResponse,
} from '../../api/types'

/** Tamaño de página del listado y del historial de clientes (el backend acepta hasta 50). */
export const TAMANIO_PAGINA_CLIENTES = 20

export const barberoApi = {
  /** 201 sin token: después hay que hacer login. 409 si el mail ya tiene cuenta. */
  registro: (datos: RegistroRequest) =>
    api.post<UsuarioResponse>('/api/v1/auth/registro', datos, { auth: false }),
  /** Siempre 200, exista o no el mail. */
  recuperar: (datos: RecuperarRequest) =>
    api.post<MensajeResponse>('/api/v1/auth/recuperar', datos, { auth: false }),
  /** 204. 400 sin errores por campo si el link no es válido o venció. */
  restablecer: (datos: RestablecerRequest) =>
    api.post<void>('/api/v1/auth/restablecer', datos, { auth: false }),
  /** 201. 409 si el link (slug) está en uso o reservado. */
  crearBarberia: (datos: CrearBarberiaRequest) =>
    api.post<BarberiaCreadaResponse>('/api/v1/barberias', datos),
  /** La barbería del token (barberiaId). */
  obtenerBarberia: () => api.get<BarberiaResponse>('/api/v1/barberia'),
  /** Edición parcial. 409 (sin codigo) solo si el slug nuevo está en uso o reservado. */
  actualizarBarberia: (datos: ActualizarBarberiaRequest) =>
    api.patch<BarberiaResponse>('/api/v1/barberia', datos),
  /** Todos los servicios de la barbería, activos primero y después por nombre. */
  listarServicios: () => api.get<ServicioResponse[]>('/api/v1/servicios?incluirInactivos=true'),
  /** 201. 409 si ya hay un servicio activo con ese nombre. */
  crearServicio: (datos: CrearServicioRequest) => api.post<ServicioResponse>('/api/v1/servicios', datos),
  /** Edición parcial. 409 si el nombre nuevo choca con otro servicio activo. */
  actualizarServicio: (id: number, datos: ActualizarServicioRequest) =>
    api.patch<ServicioResponse>(`/api/v1/servicios/${id}`, datos),
  /** 204. Baja lógica: deja de aparecer para reservar, los turnos viejos lo siguen mostrando. */
  pausarServicio: (id: number) => api.delete<void>(`/api/v1/servicios/${id}`),
  /** 409 si mientras estaba pausado se creó otro activo con el mismo nombre. */
  reactivarServicio: (id: number) => api.post<ServicioResponse>(`/api/v1/servicios/${id}/reactivar`),
  /** Semana del barbero, ordenada por día (0 = domingo) y hora de inicio. */
  listarHorarios: () => api.get<FranjaHoraria[]>('/api/v1/horarios'),
  /** Reemplaza la semana entera. 400 con errores `[i]` o `[i].campo` (i = posición en la lista enviada). */
  guardarHorarios: (franjas: FranjaHoraria[]) => api.put<FranjaHoraria[]>('/api/v1/horarios', franjas),
  /** Bloqueos que se superponen con [desde, hasta), ordenados por inicio. Rango máximo: 92 días. */
  listarBloqueos: (desde: string, hasta: string) =>
    api.get<BloqueoResponse[]>(
      `/api/v1/bloqueos?desde=${encodeURIComponent(desde)}&hasta=${encodeURIComponent(hasta)}`,
    ),
  /** 201. No cancela turnos: devuelve cuántos confirmados se pisan (`turnosAfectados`). */
  crearBloqueo: (datos: CrearBloqueoRequest) => api.post<BloqueoCreadoResponse>('/api/v1/bloqueos', datos),
  /** 204. 404 si no existe (o es de otra barbería). */
  borrarBloqueo: (id: number) => api.delete<void>(`/api/v1/bloqueos/${id}`),
  /** Días locales de la barbería de `desde` a `hasta` ("YYYY-MM-DD", inclusive, hasta 31 días). */
  verAgenda: (desde: string, hasta: string, incluirCancelados: boolean) =>
    api.get<AgendaResponse>(
      `/api/v1/agenda?desde=${desde}&hasta=${hasta}&incluirCancelados=${incluirCancelados}`,
    ),
  /**
   * CONFIRMADO en curso → COMPLETADO, con su cobro (los que terminan se completan solos). 409 ESTADO_INVALIDO o
   * TODAVIA_NO_EMPEZO.
   */
  completarTurno: (id: number) => api.post<TurnoAgendaResponse>(`/api/v1/turnos/${id}/completar`),
  /**
   * CONFIRMADO ya empezado, o COMPLETADO dentro de los 7 días → AUSENTE (libera el horario). 409 ESTADO_INVALIDO,
   * TODAVIA_NO_EMPEZO o FUERA_DE_PLAZO.
   */
  marcarAusente: (id: number) => api.post<TurnoAgendaResponse>(`/api/v1/turnos/${id}/ausente`),
  /**
   * AUSENTE dentro de los 7 días → COMPLETADO si ya terminó, CONFIRMADO si no; COMPLETADO en curso → CONFIRMADO
   * (borra el cobro). 409 ESTADO_INVALIDO (completado terminado), FUERA_DE_PLAZO u HORARIO_OCUPADO.
   */
  revertirTurno: (id: number) => api.post<TurnoAgendaResponse>(`/api/v1/turnos/${id}/revertir`),
  /** Solo un CONFIRMADO que no empezó; no se puede deshacer. 409 NO_CANCELABLE. */
  cancelarTurno: (id: number) => api.post<TurnoClienteResponse>(`/api/v1/turnos/${id}/cancelar`),
  /**
   * 201. Turno cargado a mano, sin las reglas del cliente: 409 HORARIO_OCUPADO si pisa otro turno, y 400 con
   * `errores.inicio` o `errores.cliente`. Lo que no impide guardar vuelve en `advertencias`.
   */
  cargarTurno: (datos: CargarTurnoRequest) => api.post<TurnoCargadoResponse>('/api/v1/turnos', datos),
  /** Hasta 10 fichas activas por nombre o teléfono. `q` de al menos 2 caracteres (si no, 400). */
  buscarClientes: (q: string) =>
    api.get<ClienteBusquedaResponse[]>(`/api/v1/clientes/buscar?q=${encodeURIComponent(q)}`),
  /** Fichas activas (o las dadas de baja, con `activos` false), por nombre. */
  listarClientes: (activos: boolean, page: number) =>
    api.get<PaginaResponse<ClienteListadoResponse>>(
      `/api/v1/clientes?activos=${activos}&page=${page}&size=${TAMANIO_PAGINA_CLIENTES}`,
    ),
  /** 404 si no existe o es de otra barbería. */
  obtenerCliente: (id: number) => api.get<FichaClienteResponse>(`/api/v1/clientes/${id}`),
  /** Turnos de la ficha, en todos los estados, del más nuevo al más viejo. */
  historialCliente: (id: number, page: number) =>
    api.get<PaginaResponse<TurnoHistorialResponse>>(
      `/api/v1/clientes/${id}/turnos?page=${page}&size=${TAMANIO_PAGINA_CLIENTES}`,
    ),
  /** 201. Ficha sin cuenta. 400 con `errores` por campo. */
  crearCliente: (datos: CrearClienteRequest) => api.post<FichaClienteResponse>('/api/v1/clientes', datos),
  /** Edición parcial (también las notas). 400 con `errores` por campo; 404 si no es de la barbería. */
  actualizarCliente: (id: number, datos: ActualizarClienteRequest) =>
    api.patch<FichaClienteResponse>(`/api/v1/clientes/${id}`, datos),
  /** 204. Baja lógica: el historial queda y la ficha se puede reactivar. */
  darDeBajaCliente: (id: number) => api.delete<void>(`/api/v1/clientes/${id}`),
  reactivarCliente: (id: number) => api.post<FichaClienteResponse>(`/api/v1/clientes/${id}/reactivar`),
  /** Gastos de `desde` a `hasta` ("YYYY-MM-DD", inclusive, hasta 366 días), más recientes primero. Incluye fijos pagados. */
  listarGastos: (desde: string, hasta: string) =>
    api.get<GastoResponse[]>(`/api/v1/gastos?desde=${desde}&hasta=${hasta}`),
  /** 201. 400 con `errores` por campo; 404 si la categoría no es de la barbería. */
  crearGasto: (datos: CrearGastoRequest) => api.post<GastoResponse>('/api/v1/gastos', datos),
  /** Edición parcial. 404 si no existe, es de otra barbería o es un gasto fijo. */
  actualizarGasto: (id: number, datos: ActualizarGastoRequest) =>
    api.patch<GastoResponse>(`/api/v1/gastos/${id}`, datos),
  /** 204. Borrado definitivo; 404 como en la edición. */
  borrarGasto: (id: number) => api.delete<void>(`/api/v1/gastos/${id}`),
  /** Categorías de gasto de la barbería, por nombre. */
  listarCategoriasGasto: () => api.get<CategoriaGastoResponse[]>('/api/v1/categorias-gasto'),
  /** 201. 409 (sin codigo) si ya hay una con ese nombre. */
  crearCategoriaGasto: (datos: CategoriaGastoRequest) =>
    api.post<CategoriaGastoResponse>('/api/v1/categorias-gasto', datos),
  /** 409 (sin codigo) si el nombre nuevo choca con otra categoría. */
  renombrarCategoriaGasto: (id: number, datos: CategoriaGastoRequest) =>
    api.patch<CategoriaGastoResponse>(`/api/v1/categorias-gasto/${id}`, datos),
  /** 204. 409 (sin codigo) si la categoría tiene gastos. */
  borrarCategoriaGasto: (id: number) => api.delete<void>(`/api/v1/categorias-gasto/${id}`),
  /** Fijos del mes actual de la barbería, con su estado (PAGADO / PENDIENTE) y los totales. */
  fijosDelMes: () => api.get<FijosDelMesResponse>('/api/v1/gastos-fijos/mes'),
  /** Fijos de un mes (`mes` de 1 a 12), con su estado y los totales. */
  fijosDeMes: (anio: number, mes: number) =>
    api.get<FijosDelMesResponse>(`/api/v1/gastos-fijos/mes?anio=${anio}&mes=${mes}`),
  /** 201. 400 con `errores` por campo. */
  crearGastoFijo: (datos: CrearGastoFijoRequest) =>
    api.post<GastoFijoResponse>('/api/v1/gastos-fijos', datos),
  /** Edición parcial (no toca los pagos ya registrados). 404 si no existe o está dado de baja. */
  actualizarGastoFijo: (id: number, datos: ActualizarGastoFijoRequest) =>
    api.patch<GastoFijoResponse>(`/api/v1/gastos-fijos/${id}`, datos),
  /** 204. Baja lógica: los pagos ya registrados quedan. 404 como en la edición. */
  bajaGastoFijo: (id: number) => api.delete<void>(`/api/v1/gastos-fijos/${id}`),
  /** 201. 409 (sin codigo) si ya está pagado ese mes; 400 si la fecha no es de ese mes; 404 si no existe. */
  registrarPagoFijo: (id: number, datos: RegistrarPagoFijoRequest) =>
    api.post<GastoResponse>(`/api/v1/gastos-fijos/${id}/pagos`, datos),
  /** 204. El fijo vuelve a quedar pendiente en ese mes. 404 si el pago ya no existe. */
  deshacerPagoFijo: (id: number, gastoId: number) =>
    api.delete<void>(`/api/v1/gastos-fijos/${id}/pagos/${gastoId}`),
  /** Sin inactivos: los que se ofrecen al cargar un gasto. Con inactivos: los activos primero. */
  listarProveedores: (incluirInactivos: boolean) =>
    api.get<ProveedorResponse[]>(`/api/v1/proveedores?incluirInactivos=${incluirInactivos}`),
  /** 201. 400 con `errores` por campo. */
  crearProveedor: (datos: CrearProveedorRequest) => api.post<ProveedorResponse>('/api/v1/proveedores', datos),
  /** Edición parcial: un opcional en "" se borra. 404 si no es de la barbería. */
  actualizarProveedor: (id: number, datos: ActualizarProveedorRequest) =>
    api.patch<ProveedorResponse>(`/api/v1/proveedores/${id}`, datos),
  /** 204. Baja lógica: sus gastos quedan, pero no se ofrece para gastos nuevos. */
  bajaProveedor: (id: number) => api.delete<void>(`/api/v1/proveedores/${id}`),
  reactivarProveedor: (id: number) => api.post<ProveedorResponse>(`/api/v1/proveedores/${id}/reactivar`),
  /** Todas las compras al proveedor, más recientes primero (también si está dado de baja). 404 si no existe. */
  historialProveedor: (id: number) => api.get<HistorialProveedorResponse>(`/api/v1/proveedores/${id}/gastos`),
  /** Turnos de hoy (total, completados, pendientes), lo facturado hoy y el próximo turno. */
  estadisticasHoy: () => api.get<EstadisticasHoyResponse>('/api/v1/estadisticas/hoy'),
  /** Estadísticas de un mes (`mes` de 1 a 12) en la zona de la barbería. */
  estadisticasMes: (anio: number, mes: number) =>
    api.get<EstadisticasMesResponse>(`/api/v1/estadisticas/mes?anio=${anio}&mes=${mes}`),
  /** Plan y estado de la suscripción. No lo corta el 402: con él se arma la pantalla de vencida. */
  obtenerSuscripcion: () => api.get<SuscripcionResponse>('/api/v1/suscripcion'),
  /** Planes activos, del más barato al más caro. Tampoco lo corta el 402. */
  listarPlanes: () => api.get<PlanResponse[]>('/api/v1/planes'),
}
