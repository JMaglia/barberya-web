import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cerrarSesionLocal, clearToken } from '../api/tokenStore'
import { CLAVES as CLAVES_PANEL } from '../features/barbero/consultas'
import { BarberiaPage } from '../features/cliente/BarberiaPage'
import { CLAVES as CLAVES_CLIENTE } from '../features/cliente/consultas'
import { barberiaDePrueba, json, problema, tokenDePrueba, usuarioDePrueba } from '../test/renderConRutas'
import { QUERY_KEY_ME } from './AuthContext'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './useAuth'

afterEach(() => {
  clearToken()
  vi.unstubAllGlobals()
})

function renderizar(pantalla: ReactNode, ruta = '/', path = '/') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter([{ path, element: pantalla }], { initialEntries: [ruta] })
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )
  return queryClient
}

function Sesion() {
  const { usuario, cargando, logout } = useAuth()
  if (cargando) return <p>cargando</p>
  return usuario ? <button onClick={() => void logout()}>Salir</button> : <p>sin sesión</p>
}

describe('AuthProvider', () => {
  it('si el refresh da 401 con los datos públicos en vuelo, la barbería se muestra igual', async () => {
    const pendientes: (() => void)[] = []
    let rechazarRefresh = () => {}
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input)
        return new Promise<Response>((resolve) => {
          if (url.endsWith('/auth/refresh')) rechazarRefresh = () => resolve(problema(401))
          else if (url.endsWith('/barberia-lucas'))
            pendientes.push(() => resolve(json(200, barberiaDePrueba)))
          else pendientes.push(() => resolve(json(200, [])))
        })
      }),
    )
    renderizar(
      <>
        <Sesion />
        <BarberiaPage />
      </>,
      '/barberia-lucas',
      '/:slug',
    )
    await waitFor(() => expect(pendientes.length).toBeGreaterThan(0))

    // Primero se cierra la sesión y recién después responden los datos públicos.
    rechazarRefresh()
    await screen.findByText('sin sesión')
    pendientes.forEach((responder) => responder())

    expect(await screen.findByRole('heading', { level: 1, name: 'Barbería Lucas' })).toBeInTheDocument()
  })

  it.each([
    ['al salir', () => userEvent.click(screen.getByRole('button', { name: 'Salir' }))],
    ['si el refresh deja de servir', () => Promise.resolve(act(() => cerrarSesionLocal()))],
  ])('%s no queda ningún dato privado, y los públicos siguen', async (_caso, cerrarSesion) => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input)
        if (url.endsWith('/auth/refresh')) return Promise.resolve(json(200, tokenDePrueba))
        if (url.endsWith('/auth/logout')) return Promise.resolve(new Response(null, { status: 204 }))
        return Promise.resolve(json(200, usuarioDePrueba))
      }),
    )
    const queryClient = renderizar(<Sesion />)
    await screen.findByRole('button', { name: 'Salir' })
    expect(queryClient.getQueryData(QUERY_KEY_ME)).toEqual(usuarioDePrueba)

    const publica = CLAVES_CLIENTE.barberiaPublica('barberia-lucas')
    queryClient.setQueryData(publica, barberiaDePrueba)
    queryClient.setQueryData(CLAVES_CLIENTE.misTurnosProximos, 'privado')
    queryClient.setQueryData(CLAVES_CLIENTE.misTurnosPasados, 'privado')
    Object.values(CLAVES_PANEL).forEach((clave) => queryClient.setQueryData([...clave, 'x'], 'privado'))
    await queryClient
      .getMutationCache()
      .build(queryClient, { mutationFn: () => Promise.resolve('privado') })
      .execute(undefined)
    expect(queryClient.getMutationCache().getAll()).toHaveLength(1)

    await cerrarSesion()

    expect(await screen.findByText('sin sesión')).toBeInTheDocument()
    // 'me' puede volver a figurar porque AuthProvider la observa, pero vacía.
    const conDatos = queryClient
      .getQueryCache()
      .getAll()
      .filter((query) => query.state.data !== undefined)
    expect(conDatos.map((query) => query.queryKey)).toEqual([publica])
    expect(queryClient.getMutationCache().getAll()).toHaveLength(0)
  })
})
