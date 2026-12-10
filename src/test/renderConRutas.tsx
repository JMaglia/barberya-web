/* eslint-disable react-refresh/only-export-components -- helper de tests: nunca pasa por el fast refresh */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter, RouterProvider, useLocation, type RouteObject } from 'react-router'
import { vi } from 'vitest'
import type { BarberiaResponse, MeResponse, TokenResponse } from '../api/types'
import { AuthContext, type AuthContextValue } from '../auth/AuthContext'
import { ToastProvider } from '../components/ui'

export const usuarioDePrueba: MeResponse = {
  id: 1,
  nombre: 'Lucas',
  apellido: null,
  email: 'lucas@example.com',
  telefono: '11 5555 5555',
  emailVerificado: false,
  perfilCompleto: true,
  barberiaId: null,
  rol: null,
}

export const barberiaDePrueba: BarberiaResponse = {
  id: 9,
  nombre: 'Barbería Lucas',
  slug: 'barberia-lucas',
  telefono: '11 5555 5555',
  direccion: null,
  zonaHoraria: 'America/Argentina/Buenos_Aires',
  cancelarHastaHoras: 24,
  reservaMaxDias: 30,
  reservaMinMinutos: 60,
  pausaEntreTurnosMin: 0,
  activa: true,
}

/** Dueño de `barberiaDePrueba`, ya logueado. */
export const authDuenio = () =>
  authFalso({
    usuario: { ...usuarioDePrueba, rol: 'DUENO', barberiaId: 9 },
    rol: 'DUENO',
    barberiaId: 9,
    autenticado: true,
  })

export const tokenDePrueba: TokenResponse = {
  accessToken: 'token-login',
  tipo: 'Bearer',
  expiraEnSegundos: 900,
}

/** AuthContext falso: por defecto sin sesión; `login` es un mock que devuelve `meDespuesDelLogin`. */
export function authFalso(
  parcial: Partial<AuthContextValue> = {},
  meDespuesDelLogin: MeResponse = usuarioDePrueba,
) {
  const noUsar = () => Promise.reject(new Error('no usar en el test'))
  const valor: AuthContextValue = {
    usuario: null,
    rol: null,
    barberiaId: null,
    perfilCompleto: false,
    autenticado: false,
    cargando: false,
    login: vi.fn<AuthContextValue['login']>().mockResolvedValue(meDespuesDelLogin),
    logout: noUsar,
    refrescarUsuario: noUsar,
    ...parcial,
  }
  return valor
}

/** Muestra la ruta actual, para comprobar redirecciones. */
function MostrarRuta() {
  const location = useLocation()
  return <p data-testid="ruta">{location.pathname + location.search}</p>
}

type Opciones = {
  /** Ruta inicial (con query). */
  ruta: string
  /** Patrón de la ruta que se prueba (por defecto, el pathname de `ruta`). */
  path?: string
  /** State de la navegación inicial. */
  state?: unknown
  auth?: AuthContextValue
}

/**
 * Renderiza una pantalla dentro de un router en memoria con QueryClient, ToastProvider y un AuthContext falso.
 * Cualquier otra ruta muestra la ruta a la que se fue (ver `rutaActual()`).
 */
export function renderConRutas(pantalla: ReactNode, { ruta, path, state, auth = authFalso() }: Opciones) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const [pathname, query] = ruta.split('?')
  const rutas: RouteObject[] = [
    { path: path ?? pathname, element: pantalla },
    { path: '*', element: <MostrarRuta /> },
  ]
  const router = createMemoryRouter(rutas, {
    initialEntries: [{ pathname, search: query ? `?${query}` : '', state }],
  })
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthContext.Provider value={auth}>
          <RouterProvider router={router} />
        </AuthContext.Provider>
      </ToastProvider>
    </QueryClientProvider>,
  )
  return { router, auth }
}

/** Espera a que la pantalla haya redirigido y devuelve la ruta a la que fue. */
export async function rutaActual() {
  return (await screen.findByTestId('ruta')).textContent
}

/** Respuesta JSON para el fetch simulado. */
export function json(status: number, cuerpo?: unknown, headers: Record<string, string> = {}) {
  return new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })
}

/** ProblemDetail como lo arma ManejadorErrores del backend. */
export function problema(
  status: number,
  extra: Record<string, unknown> = {},
  headers: Record<string, string> = {},
) {
  return json(
    status,
    { title: 'Error', status, detail: `Detalle ${status}`, ...extra },
    {
      'Content-Type': 'application/problem+json',
      ...headers,
    },
  )
}

/** Simula fetch: `responder` recibe la URL, el método y el body ya parseado. */
export function simularFetch(responder: (url: string, metodo: string, body: unknown) => Response) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined
    return Promise.resolve(responder(String(input), init?.method ?? 'GET', body))
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** URLs pedidas al fetch simulado. */
export function urlsPedidas(fetchMock: ReturnType<typeof simularFetch>) {
  return fetchMock.mock.calls.map(([input]) => String(input))
}
