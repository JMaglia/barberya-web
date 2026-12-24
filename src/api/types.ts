// Tipos escritos a mano para lo que usa este PR. Para generar el resto desde /v3/api-docs, ver src/api/README.md.

export type Rol = 'DUENO' | 'BARBERO'

/** Respuesta de login, google, codigo/verificar y refresh. La cookie del refresh viaja aparte (httpOnly). */
export interface TokenResponse {
  accessToken: string
  tipo: string
  expiraEnSegundos: number
}

export interface LoginRequest {
  email: string
  password: string
  mantenerSesion: boolean
}

/** GET /api/v1/me. `barberiaId` y `rol` son null si el usuario no es miembro de ninguna barbería. */
export interface MeResponse {
  id: number
  nombre: string | null
  apellido: string | null
  email: string
  telefono: string | null
  emailVerificado: boolean
  perfilCompleto: boolean
  barberiaId: number | null
  rol: Rol | null
}

/** Formato de error del backend (RFC 7807), con mensajes en español. */
export interface ProblemDetail {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  codigo?: string
  errores?: Record<string, string>
}

// Registro, recuperación de contraseña y alta de barbería (auth/dto y barberia/dto del backend).

/** POST /api/v1/auth/registro. */
export interface RegistroRequest {
  nombre: string
  email: string
  telefono: string
  password: string
}

/** Respuesta del registro (201, sin token: después hay que hacer login). */
export interface UsuarioResponse {
  id: number
  nombre: string
  email: string
  telefono: string
}

/** POST /api/v1/auth/recuperar. */
export interface RecuperarRequest {
  email: string
}

export interface MensajeResponse {
  mensaje: string
}

/** POST /api/v1/auth/restablecer. El token viene en el link del mail (/restablecer?token=...). */
export interface RestablecerRequest {
  token: string
  nuevaPassword: string
}

/** POST /api/v1/barberias. */
export interface CrearBarberiaRequest {
  nombre: string
  telefono: string
  direccion?: string
  /** Opcional: si no viene, el backend lo arma con el nombre. */
  slug?: string
  /** Zona IANA. Opcional: por defecto America/Argentina/Buenos_Aires. */
  zonaHoraria?: string
}

export interface BarberiaResponse {
  id: number
  nombre: string
  slug: string
  telefono: string
  direccion: string | null
  zonaHoraria: string
  cancelarHastaHoras: number
  reservaMaxDias: number
  reservaMinMinutos: number
  pausaEntreTurnosMin: number
  activa: boolean
}

/** Respuesta del alta. `token` ya trae barberiaId y rol DUENO: se usa con login(token), sin refresh. */
export interface BarberiaCreadaResponse {
  barberia: BarberiaResponse
  token: TokenResponse
}

/** PATCH /api/v1/barberia. Edición parcial: lo que no viene no cambia. `direccion` vacía la borra. */
export interface ActualizarBarberiaRequest {
  nombre?: string
  telefono?: string
  direccion?: string
  /** Si cambia, el link viejo deja de andar. 409 si está en uso o reservado. */
  slug?: string
  /** Zona IANA. */
  zonaHoraria?: string
  /** 0 a 168. */
  cancelarHastaHoras?: number
  /** 1 a 365. */
  reservaMaxDias?: number
  /** 0 a 1440. */
  reservaMinMinutos?: number
  /** 0 a 120. */
  pausaEntreTurnosMin?: number
}

/** GET /api/v1/servicios. `precio` llega como número (BigDecimal con 2 decimales). */
export interface ServicioResponse {
  id: number
  nombre: string
  descripcion: string | null
  duracionMin: number
  precio: number
  /** false: dado de baja (pausado), no aparece para reservar. */
  activo: boolean
}

/** POST /api/v1/servicios. 409 si ya hay un servicio activo con ese nombre. */
export interface CrearServicioRequest {
  /** Hasta 80. */
  nombre: string
  /** Hasta 500. */
  descripcion?: string
  /** 5 a 480, múltiplo de 5. */
  duracionMin: number
  /** Mayor a 0, hasta 2 decimales. */
  precio: number
}

/** PATCH /api/v1/servicios/{id}. Edición parcial: lo que no viene no cambia. `descripcion` vacía la borra. */
export interface ActualizarServicioRequest {
  nombre?: string
  descripcion?: string
  duracionMin?: number
  precio?: number
}

/** GET/PUT /api/v1/horarios. El PUT reemplaza la semana entera (lista vacía = cerrado todos los días). */
export interface FranjaHoraria {
  /** 0 (domingo) a 6 (sábado). */
  diaSemana: number
  /** "HH:mm", múltiplo de 5 minutos. */
  horaInicio: string
  /** "HH:mm", posterior a horaInicio (sin 24:00 ni cruzar la medianoche). */
  horaFin: string
}

/** POST /api/v1/bloqueos. Instantes ISO-8601 con offset. */
export interface CrearBloqueoRequest {
  inicio: string
  /** Posterior al inicio y futuro; hasta 90 días después del inicio. */
  fin: string
  /** Hasta 120. */
  motivo?: string
}

/** GET /api/v1/bloqueos. `inicio` y `fin` llegan en UTC (Instant). */
export interface BloqueoResponse {
  id: number
  inicio: string
  fin: string
  motivo: string | null
}

/** Respuesta del POST: `turnosAfectados` son los turnos confirmados que se pisan con el bloqueo (no se cancelan). */
export interface BloqueoCreadoResponse extends BloqueoResponse {
  turnosAfectados: number
}

// Login del cliente sin contraseña (código por mail o Google) y perfil (auth/dto del backend).

/** POST /api/v1/auth/codigo/solicitar. Responde 200 siempre, tenga cuenta o no el mail. */
export interface SolicitarCodigoRequest {
  email: string
}

/** POST /api/v1/auth/codigo/verificar. 401 si el código no es válido o venció. */
export interface VerificarCodigoRequest {
  email: string
  /** 6 dígitos. */
  codigo: string
  mantenerSesion: boolean
}

/** POST /api/v1/auth/google. `idToken` es el `credential` que devuelve Google Identity Services. */
export interface GoogleLoginRequest {
  idToken: string
  mantenerSesion: boolean
}

/** PATCH /api/v1/me. Completa el perfil (nombre y celular) antes de reservar. */
export interface ActualizarPerfilRequest {
  /** Hasta 80. */
  nombre: string
  /** Hasta 80. Opcional. */
  apellido?: string
  /** Formato de validacion/Telefono.java. */
  telefono: string
}

/** GET /api/v1/public/barberias/{slug}: lo que ve cualquiera desde el link de la barbería. */
export interface BarberiaPublicaResponse {
  nombre: string
  slug: string
  direccion: string | null
  telefono: string
  zonaHoraria: string
  cancelarHastaHoras: number
  reservaMaxDias: number
  reservaMinMinutos: number
}

// Reserva del cliente (servicio/dto, disponibilidad/dto y turno/dto del backend).

/** GET /api/v1/public/barberias/{slug}/servicios. Solo los activos. */
export interface ServicioPublicoResponse {
  id: number
  nombre: string
  descripcion: string | null
  duracionMin: number
  precio: number
}

/** Un día de la disponibilidad. `horarios` vacío: ese día no hay lugar. */
export interface DiaDisponible {
  /** "YYYY-MM-DD" en la zona de la barbería. */
  fecha: string
  /** Inicios libres, ISO-8601 con el offset de la zona ("2026-12-11T10:00:00-03:00"). */
  horarios: string[]
}

/** GET /api/v1/public/barberias/{slug}/disponibilidad?servicioId&desde&hasta (fechas "YYYY-MM-DD", hasta 14 días). */
export interface DisponibilidadResponse {
  zonaHoraria: string
  duracionMin: number
  dias: DiaDisponible[]
}

/** POST /api/v1/barberias/{slug}/turnos. `inicio` tal cual vino en la disponibilidad. */
export interface ReservarTurnoRequest {
  servicioId: number
  inicio: string
}

// Agenda y turnos del barbero (agenda/dto y turno/dto del backend).

/** Valores de turnos.estado. AUSENTE = "no vino" (libera el horario). */
export type EstadoTurno = 'CONFIRMADO' | 'COMPLETADO' | 'CANCELADO' | 'AUSENTE'

export type CanceladoPor = 'CLIENTE' | 'BARBERO'

export interface ServicioTurno {
  nombre: string
  duracionMin: number
}

/** `telefono` null si la ficha no lo tiene: sin él no hay botón de WhatsApp. */
export interface ClienteTurno {
  nombre: string
  telefono: string | null
}

/** Un turno en la agenda. `inicio` y `fin` con el offset de la barbería. `canceladoPor` solo en los cancelados. */
export interface TurnoAgendaResponse {
  id: number
  inicio: string
  fin: string
  estado: EstadoTurno
  precio: number
  servicio: ServicioTurno
  cliente: ClienteTurno
  canceladoPor: CanceladoPor | null
  /** Si se puede marcar que no vino (un confirmado ya terminado viene COMPLETADO solo). */
  puedeMarcarAusente: boolean
  /** Hasta cuándo se puede marcar "no vino" o deshacerlo (fin + 7 días, con offset). null en cancelados. */
  ausenteHasta: string | null
}

/** Un bloqueo de varios días aparece en cada día que toca, siempre con su inicio y fin completos (con offset). */
export interface BloqueoDia {
  id: number
  inicio: string
  fin: string
  motivo: string | null
}

/** "YYYY-MM-DD" local de la barbería, con sus turnos (ordenados por inicio) y bloqueos. */
export interface DiaAgenda {
  fecha: string
  turnos: TurnoAgendaResponse[]
  bloqueos: BloqueoDia[]
}

/** GET /api/v1/agenda?desde&hasta&incluirCancelados: vienen todos los días del rango (hasta 31), aunque estén vacíos. */
export interface AgendaResponse {
  zonaHoraria: string
  dias: DiaAgenda[]
}

/** Turno visto por el cliente: respuesta de reservar y de cancelar (/turnos/{id}/cancelar y /mis-turnos/{id}/cancelar). */
export interface TurnoClienteResponse {
  id: number
  inicio: string
  fin: string
  estado: EstadoTurno
  precio: number
  servicio: ServicioTurno
  /** `direccion` y `telefono` pueden venir null (columnas opcionales de la barbería). */
  barberia: { nombre: string; slug: string; direccion: string | null; telefono: string | null }
  /** Se puede cancelar hasta este instante (inicio menos cancelarHastaHoras). */
  cancelableHasta: string
}

/** GET /api/v1/mis-turnos. */
export interface MiTurnoResponse extends TurnoClienteResponse {
  servicioId: number
  puedeCancelar: boolean
}

// Turno cargado a mano por el barbero (turno/dto y cliente/dto del backend).

/** Avisos que no impidieron guardar: no entra en una franja de atención o se pisa con un bloqueo. */
export type AdvertenciaTurno = 'FUERA_DE_HORARIO' | 'PISA_BLOQUEO'

/** Ficha que crea el barbero al cargar el turno (queda sin cuenta). Teléfono y mail opcionales para el backend. */
export interface ClienteNuevoRequest {
  nombre: string
  telefono?: string
  email?: string
}

/**
 * POST /api/v1/turnos. Va exactamente uno de `clienteId` o `clienteNuevo` (si no, 400 con `errores.cliente`).
 * `inicio` con offset; puede haber empezado hasta 24 h antes y ser hasta un año adelante (si no, `errores.inicio`).
 */
export interface CargarTurnoRequest {
  servicioId: number
  inicio: string
  clienteId?: number
  clienteNuevo?: ClienteNuevoRequest
  notas?: string
}

/** El turno recién cargado y sus advertencias (lista vacía si no hay). */
export interface TurnoCargadoResponse {
  turno: TurnoAgendaResponse
  advertencias: AdvertenciaTurno[]
}

/** GET /api/v1/clientes/buscar?q (desde 2 caracteres): hasta 10 fichas activas por nombre o teléfono. */
export interface ClienteBusquedaResponse {
  id: number
  nombre: string
  telefono: string | null
}

// Fichas de clientes del barbero (cliente/dto y comun/dto/PaginaResponse del backend).

/** Una página de un listado. `pagina` empieza en 0 (los query params siguen siendo `page` y `size`). */
export interface PaginaResponse<T> {
  contenido: T[]
  pagina: number
  tamanio: number
  totalElementos: number
  totalPaginas: number
}

/** GET /api/v1/clientes: una ficha del listado (por nombre). `ultimaVisita`: inicio del último COMPLETADO. */
export interface ClienteListadoResponse {
  id: number
  nombre: string
  telefono: string | null
  tieneCuenta: boolean
  turnosCompletados: number
  ultimaVisita: string | null
}

/** Resumen de los turnos de la ficha: `totalGastado` y `ultimaVisita` cuentan solo los COMPLETADO. */
export interface ResumenFicha {
  turnosCompletados: number
  ausencias: number
  cancelados: number
  totalGastado: number
  ultimaVisita: string | null
}

/** GET /api/v1/clientes/{id}: la ficha vista por el barbero. Fechas con el offset de la barbería. */
export interface FichaClienteResponse {
  id: number
  nombre: string
  telefono: string | null
  email: string | null
  notas: string | null
  activo: boolean
  tieneCuenta: boolean
  creadoEn: string
  resumen: ResumenFicha
}

/** GET /api/v1/clientes/{id}/turnos: un turno del historial (todos los estados, del más nuevo al más viejo). */
export interface TurnoHistorialResponse {
  id: number
  inicio: string
  fin: string
  estado: EstadoTurno
  precio: number
  servicio: ServicioTurno
  canceladoPor: CanceladoPor | null
}

/** POST /api/v1/clientes (201): ficha cargada a mano, sin cuenta. Solo el nombre es obligatorio. */
export interface CrearClienteRequest {
  nombre: string
  telefono?: string
  email?: string
  notas?: string
}

/** PATCH /api/v1/clientes/{id}: un campo ausente no cambia; un opcional vacío ("") se borra. */
export interface ActualizarClienteRequest {
  nombre?: string
  telefono?: string
  email?: string
  notas?: string
}

/** Categoría de un gasto, tal como viene adentro de GastoResponse. */
export interface CategoriaGastoResumen {
  id: number
  nombre: string
}

/** Proveedor de un gasto (puede estar dado de baja si el gasto es viejo). */
export interface ProveedorGastoResumen {
  id: number
  nombre: string
  activo: boolean
}

/**
 * GET /api/v1/gastos: gasto variable o fijo pagado (`esFijo`). Los fijos se editan y se borran solo desde
 * /gastos-fijos (por /gastos dan 404). `precioUnitario` = monto / cantidad, null sin cantidad.
 */
export interface GastoResponse {
  id: number
  descripcion: string
  monto: number
  /** "YYYY-MM-DD", fecha local de la barbería (sin hora). */
  fecha: string
  cantidad: number | null
  precioUnitario: number | null
  categoria: CategoriaGastoResumen | null
  proveedor: ProveedorGastoResumen | null
  esFijo: boolean
  gastoFijoId: number | null
}

/** POST /api/v1/gastos (201): gasto variable. La categoría es obligatoria. */
export interface CrearGastoRequest {
  descripcion: string
  monto: number
  fecha: string
  categoriaId: number
  proveedorId?: number
  cantidad?: number
}

/**
 * PATCH /api/v1/gastos/{id}: un campo ausente no cambia. Para sacar la cantidad o el proveedor, `quitarCantidad` /
 * `quitarProveedor` en true (no van junto con el valor: 400).
 */
export interface ActualizarGastoRequest {
  descripcion?: string
  monto?: number
  fecha?: string
  categoriaId?: number
  proveedorId?: number
  cantidad?: number
  quitarProveedor?: boolean
  quitarCantidad?: boolean
}

/** GET /api/v1/categorias-gasto: lista por nombre, sin paginar. */
export interface CategoriaGastoResponse {
  id: number
  nombre: string
}

/** POST y PATCH /api/v1/categorias-gasto: 409 si el nombre ya existe (sin importar mayúsculas). */
export interface CategoriaGastoRequest {
  nombre: string
}

/** GET, POST y PATCH /api/v1/gastos-fijos: plantilla de un gasto mensual (alquiler, luz, internet). */
export interface GastoFijoResponse {
  id: number
  concepto: string
  monto: number
  /** 1 a 28, para que exista en todos los meses. */
  diaDelMes: number
  activo: boolean
}

/** POST /api/v1/gastos-fijos (201). */
export interface CrearGastoFijoRequest {
  concepto: string
  monto: number
  diaDelMes: number
}

/** PATCH /api/v1/gastos-fijos/{id}: un campo ausente no cambia. 404 si no existe o está dado de baja. */
export interface ActualizarGastoFijoRequest {
  concepto?: string
  monto?: number
  diaDelMes?: number
}

export type EstadoGastoFijo = 'PAGADO' | 'PENDIENTE'

/** Pago de un fijo en el mes (es un gasto con `esFijo`). */
export interface PagoGastoFijo {
  gastoId: number
  monto: number
  /** "YYYY-MM-DD". */
  fecha: string
}

/** Un fijo en un mes. `monto` y `diaDelMes` son los de la plantilla; `pago` es null si está pendiente. */
export interface GastoFijoDelMes {
  gastoFijoId: number
  concepto: string
  monto: number
  diaDelMes: number
  /** false: dado de baja, pero con un pago en ese mes. */
  activo: boolean
  estado: EstadoGastoFijo
  pago: PagoGastoFijo | null
}

/**
 * GET /api/v1/gastos-fijos/mes?anio&mes (sin parámetros, el mes actual de la barbería). `totalPagado` suma lo
 * pagado; `totalPendiente`, el monto de la plantilla de los que faltan.
 */
export interface FijosDelMesResponse {
  anio: number
  mes: number
  totalPagado: number
  totalPendiente: number
  fijos: GastoFijoDelMes[]
}

/**
 * POST /api/v1/gastos-fijos/{id}/pagos (201, devuelve el GastoResponse). Sin `monto`, el de la plantilla; sin
 * `fecha`, el día del mes de la plantilla. La fecha tiene que caer en `anio`/`mes` (400). 409 (sin codigo) si ya
 * está pagado ese mes.
 */
export interface RegistrarPagoFijoRequest {
  anio: number
  mes: number
  monto?: number
  fecha?: string
}

/** GET /api/v1/proveedores (`incluirInactivos`): por nombre, sin paginar; con inactivos, los activos primero. */
export interface ProveedorResponse {
  id: number
  nombre: string
  rubro: string | null
  telefono: string | null
  email: string | null
  notas: string | null
  activo: boolean
}

/** POST /api/v1/proveedores (201). */
export interface CrearProveedorRequest {
  nombre: string
  rubro?: string
  telefono?: string
  email?: string
  notas?: string
}

/** PATCH /api/v1/proveedores/{id}: un campo ausente no cambia; un opcional en "" se borra. */
export interface ActualizarProveedorRequest {
  nombre?: string
  rubro?: string
  telefono?: string
  email?: string
  notas?: string
}

/** GET /api/v1/proveedores/{id}/gastos: compras al proveedor, más recientes primero (también si está dado de baja). */
export interface HistorialProveedorResponse {
  proveedor: ProveedorGastoResumen
  totalGastado: number
  cantidadCompras: number
  gastos: GastoResponse[]
}

/** Turnos de hoy. `total` no cuenta los cancelados; `pendientes` son los CONFIRMADO. */
export interface TurnosHoy {
  total: number
  completados: number
  pendientes: number
}

/** Próximo turno confirmado de hoy. `inicio` con el offset de la barbería. */
export interface ProximoTurnoHoy {
  inicio: string
  cliente: string
  servicio: string
}

/** GET /api/v1/estadisticas/hoy: el día local de la barbería. `proximoTurno` es null si no queda ninguno hoy. */
export interface EstadisticasHoyResponse {
  /** "YYYY-MM-DD". */
  fecha: string
  turnos: TurnosHoy
  facturado: number
  proximoTurno: ProximoTurnoHoy | null
}

/** Turnos completados en un día de la semana (0 = domingo). */
export interface DiaSemanaEstadistica {
  diaSemana: number
  completados: number
}

/** `pagado` suma lo pagado; `pendiente`, el monto de la plantilla de los que faltan. */
export interface FijosEstadistica {
  total: number
  pagado: number
  pendiente: number
}

/** `total` = fijos + variables. */
export interface GastosEstadistica {
  fijos: FijosEstadistica
  variables: number
  total: number
}

/** Cortes al ticket promedio para cubrir los fijos. `cortesParaCubrir` es null sin ticket promedio. */
export interface CoberturaFijos {
  cortesParaCubrir: number | null
  cortesRealizados: number
}

export interface MesAnteriorEstadistica {
  anio: number
  mes: number
  facturacion: number
  cortes: number
}

/**
 * GET /api/v1/estadisticas/mes?anio&mes (sin parámetros, el mes actual; los dos juntos o 400), en la zona de la
 * barbería. `ticketPromedio` es null sin cortes; `diasConMasTurnos` trae siempre los 7 días (0 = domingo).
 * `resultado` = facturación − gastos.
 */
export interface EstadisticasMesResponse {
  anio: number
  mes: number
  facturacion: number
  cortes: number
  ticketPromedio: number | null
  cancelados: number
  noVinieron: number
  diasConMasTurnos: DiaSemanaEstadistica[]
  gastos: GastosEstadistica
  resultado: number
  coberturaFijos: CoberturaFijos
  mesAnterior: MesAnteriorEstadistica
}

/** Estado efectivo de la suscripción: si `fechaFin` ya pasó, el backend dice VENCIDA aunque no la haya marcado. */
export type EstadoSuscripcion = 'PRUEBA' | 'ACTIVA' | 'VENCIDA' | 'CANCELADA'

/**
 * GET /api/v1/suscripcion (rol DUENO; anda aunque esté vencida). 404 si la barbería no tiene suscripción.
 * `fechaFin` es el último día con acceso, ya en la zona de la barbería (null en una ACTIVA sin fecha). `diasRestantes`
 * es 0 si está vencida, cancelada o sin fecha, y también el último día de prueba (que sigue en PRUEBA).
 */
export interface SuscripcionResponse {
  plan: string
  precioMensual: number
  estado: EstadoSuscripcion
  fechaFin: string | null
  diasRestantes: number
  zonaHoraria: string
  /** Para decidir (`plan` es solo el nombre para mostrar). */
  codigoPlan?: CodigoPlan
  funciones?: FuncionPlan[]
}

export type CodigoPlan = 'BASICO' | 'PRO'

/** Lo que puede incluir un plan. GASTOS son los variables y los fijos. */
export type FuncionPlan =
  | 'RESERVAS_ONLINE'
  | 'AGENDA'
  | 'TURNOS'
  | 'CLIENTES'
  | 'GASTOS'
  | 'PROVEEDORES'
  | 'CATEGORIAS_GASTO'
  | 'ESTADISTICAS_MES'

/** GET /api/v1/planes (rol DUENO; anda aunque esté vencida): los activos, del más barato al más caro. */
export interface PlanResponse {
  codigo: CodigoPlan
  nombre: string
  precioMensual: number
  funciones: FuncionPlan[]
}
