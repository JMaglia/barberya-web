import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authApi } from '../api/auth'
import { refrescarToken } from '../api/refresh'
import { clearToken, onSesionCerrada, setToken } from '../api/tokenStore'
import type { TokenResponse } from '../api/types'
import { AuthContext, QUERY_KEY_ME, type AuthContextValue } from './AuthContext'

type EstadoSesion = 'iniciando' | 'activa' | 'cerrada'

/**
 * Borra lo privado al cerrar la sesión. Los datos públicos de la barbería (claves que empiezan con 'publica')
 * se piden sin token y quedan: borrarlos con el pedido en curso deja la pantalla cargando para siempre.
 */
function borrarDatosPrivados(queryClient: QueryClient) {
  queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'publica' })
  queryClient.getMutationCache().clear()
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [sesion, setSesion] = useState<EstadoSesion>('iniciando')

  // Al abrir la app: si hay cookie del refresh, recupera la sesión. El refresh es único (single-flight + lock),
  // así que el doble efecto del StrictMode no manda dos.
  useEffect(() => {
    let vigente = true
    refrescarToken().then(
      () => vigente && setSesion('activa'),
      () => vigente && setSesion('cerrada'),
    )
    return () => {
      vigente = false
    }
  }, [])

  useEffect(
    () =>
      onSesionCerrada(() => {
        setSesion('cerrada')
        borrarDatosPrivados(queryClient)
      }),
    [queryClient],
  )

  const me = useQuery({
    queryKey: QUERY_KEY_ME,
    queryFn: authApi.me,
    enabled: sesion === 'activa',
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

  const cargarMe = useCallback(
    () => queryClient.fetchQuery({ queryKey: QUERY_KEY_ME, queryFn: authApi.me, staleTime: 0 }),
    [queryClient],
  )

  const login = useCallback(
    async (token: TokenResponse) => {
      setToken(token.accessToken)
      const usuario = await cargarMe()
      setSesion('activa')
      return usuario
    },
    [cargarMe],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Aunque falle el pedido, la sesión local se cierra igual.
    } finally {
      clearToken()
      borrarDatosPrivados(queryClient)
      setSesion('cerrada')
    }
  }, [queryClient])

  const valor = useMemo<AuthContextValue>(() => {
    const usuario = sesion === 'activa' ? (me.data ?? null) : null
    return {
      usuario,
      rol: usuario?.rol ?? null,
      barberiaId: usuario?.barberiaId ?? null,
      perfilCompleto: usuario?.perfilCompleto ?? false,
      autenticado: usuario !== null,
      cargando: sesion === 'iniciando' || (sesion === 'activa' && me.isPending),
      login,
      logout,
      refrescarUsuario: cargarMe,
    }
  }, [sesion, me.data, me.isPending, login, logout, cargarMe])

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
