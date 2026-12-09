import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { MeResponse } from '../api/types'
import { AuthContext, type AuthContextValue } from './AuthContext'
import { RequireAuth } from './RequireAuth'
import { RequireRol } from './RequireRol'
import { esSlugReservado } from '../routes/slugsReservados'

const usuario: MeResponse = {
  id: 1,
  nombre: 'Ana',
  apellido: 'Pérez',
  email: 'ana@example.com',
  telefono: null,
  emailVerificado: true,
  perfilCompleto: true,
  barberiaId: null,
  rol: null,
}

function auth(parcial: Partial<AuthContextValue>): AuthContextValue {
  const noUsar = () => Promise.reject(new Error('no usar en el test'))
  return {
    usuario: null,
    rol: null,
    barberiaId: null,
    perfilCompleto: false,
    autenticado: false,
    cargando: false,
    login: noUsar,
    logout: noUsar,
    refrescarUsuario: noUsar,
    ...parcial,
  }
}

function MostrarRuta() {
  const location = useLocation()
  return <p>ruta: {location.pathname + location.search}</p>
}

function renderizar(valor: AuthContextValue, ruta: string) {
  const router = createMemoryRouter(
    [
      { element: <RequireAuth />, children: [{ path: '/mis-turnos', element: <p>mis turnos</p> }] },
      { element: <RequireRol rol="DUENO" />, children: [{ path: '/panel/agenda', element: <p>agenda</p> }] },
      { path: '*', element: <MostrarRuta /> },
    ],
    { initialEntries: [ruta] },
  )
  render(
    <AuthContext.Provider value={valor}>
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  )
}

describe('rutas protegidas', () => {
  it('sin sesión manda a /entrar con la ruta de vuelta', async () => {
    renderizar(auth({}), '/mis-turnos?x=1')
    expect(
      await screen.findByText(`ruta: /entrar?volver=${encodeURIComponent('/mis-turnos?x=1')}`),
    ).toBeInTheDocument()
  })

  it('con sesión muestra la pantalla', async () => {
    renderizar(auth({ usuario, autenticado: true }), '/mis-turnos')
    expect(await screen.findByText('mis turnos')).toBeInTheDocument()
  })

  it('el panel exige rol DUENO: un cliente vuelve al inicio', async () => {
    renderizar(auth({ usuario, autenticado: true }), '/panel/agenda')
    expect(await screen.findByText('ruta: /')).toBeInTheDocument()
  })

  it('el panel deja entrar al DUENO', async () => {
    renderizar(
      auth({ usuario: { ...usuario, rol: 'DUENO' }, autenticado: true, rol: 'DUENO' }),
      '/panel/agenda',
    )
    expect(await screen.findByText('agenda')).toBeInTheDocument()
  })
})

describe('slugs reservados', () => {
  it('reconoce las rutas del front y del backend', () => {
    expect(esSlugReservado('panel')).toBe(true)
    expect(esSlugReservado('mis-turnos')).toBe(true)
    expect(esSlugReservado('precios')).toBe(true)
    expect(esSlugReservado('barberia-don-juan')).toBe(false)
  })
})
