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
