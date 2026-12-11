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

export type EstadoTurno = 'CONFIRMADO' | 'COMPLETADO' | 'CANCELADO' | 'AUSENTE'

/** Turno visto por el cliente (respuesta de reservar y de cancelar). */
export interface TurnoClienteResponse {
  id: number
  inicio: string
  fin: string
  estado: EstadoTurno
  precio: number
  servicio: { nombre: string; duracionMin: number }
  barberia: { nombre: string; slug: string; direccion: string | null; telefono: string | null }
  /** Se puede cancelar hasta este instante (inicio menos cancelarHastaHoras). */
  cancelableHasta: string
}

/** GET /api/v1/mis-turnos. */
export interface MiTurnoResponse extends TurnoClienteResponse {
  servicioId: number
  puedeCancelar: boolean
}

/** Página de resultados del backend (comun/dto/PaginaResponse). */
export interface PaginaResponse<T> {
  contenido: T[]
  pagina: number
  tamanio: number
  totalElementos: number
  totalPaginas: number
}
