import { createContext } from 'react'
import type { MeResponse, Rol, TokenResponse } from '../api/types'

export interface AuthContextValue {
  usuario: MeResponse | null
  rol: Rol | null
  barberiaId: number | null
  perfilCompleto: boolean
  autenticado: boolean
  /** true mientras se intenta recuperar la sesión al abrir la app o se carga /me. */
  cargando: boolean
  /** Guarda el token que devuelven login, google, codigo/verificar o POST /barberias, y carga /me. */
  login: (token: TokenResponse) => Promise<MeResponse>
  logout: () => Promise<void>
  /** Vuelve a pedir /me (ej. después de completar el perfil). */
  refrescarUsuario: () => Promise<MeResponse>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

/** Clave de TanStack Query para /me: invalidarla vuelve a cargar el usuario. */
export const QUERY_KEY_ME = ['me'] as const
