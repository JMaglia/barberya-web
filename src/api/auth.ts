import { api } from './client'
import type {
  ActualizarPerfilRequest,
  GoogleLoginRequest,
  LoginRequest,
  MensajeResponse,
  MeResponse,
  SolicitarCodigoRequest,
  TokenResponse,
  VerificarCodigoRequest,
} from './types'

// El refresh no está acá: va siempre por refrescarToken() (src/api/refresh.ts), que garantiza uno solo a la vez.
export const authApi = {
  login: (datos: LoginRequest) => api.post<TokenResponse>('/api/v1/auth/login', datos, { auth: false }),
  logout: () => api.post<void>('/api/v1/auth/logout', undefined, { auth: false }),
  me: () => api.get<MeResponse>('/api/v1/me'),
  /** Manda el código de 6 dígitos al mail (en desarrollo llega a Mailpit). */
  solicitarCodigo: (datos: SolicitarCodigoRequest) =>
    api.post<MensajeResponse>('/api/v1/auth/codigo/solicitar', datos, { auth: false }),
  verificarCodigo: (datos: VerificarCodigoRequest) =>
    api.post<TokenResponse>('/api/v1/auth/codigo/verificar', datos, { auth: false }),
  google: (datos: GoogleLoginRequest) =>
    api.post<TokenResponse>('/api/v1/auth/google', datos, { auth: false }),
  /** Completa el perfil (nombre y celular). Devuelve /me actualizado, con perfilCompleto. */
  actualizarPerfil: (datos: ActualizarPerfilRequest) => api.patch<MeResponse>('/api/v1/me', datos),
}
