import { api } from './client'
import type { LoginRequest, MeResponse, TokenResponse } from './types'

// El refresh no está acá: va siempre por refrescarToken() (src/api/refresh.ts), que garantiza uno solo a la vez.
export const authApi = {
  login: (datos: LoginRequest) => api.post<TokenResponse>('/api/v1/auth/login', datos, { auth: false }),
  logout: () => api.post<void>('/api/v1/auth/logout', undefined, { auth: false }),
  me: () => api.get<MeResponse>('/api/v1/me'),
}
