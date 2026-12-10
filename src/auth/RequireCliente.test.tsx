import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'
import { authFalso, usuarioDePrueba } from '../test/renderConRutas'
import { AuthContext, type AuthContextValue } from './AuthContext'
import { RequireCliente } from './RequireCliente'

function MostrarRuta() {
  const location = useLocation()
  return <p>ruta: {location.pathname + location.search}</p>
}

function renderizar(valor: AuthContextValue, ruta: string) {
  const router = createMemoryRouter(
    [
      { element: <RequireCliente />, children: [{ path: '/mis-turnos', element: <p>mis turnos</p> }] },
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

describe('RequireCliente', () => {
  it('mientras carga la sesión no redirige', () => {
    renderizar(authFalso({ cargando: true }), '/mis-turnos')
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByText(/ruta:/)).not.toBeInTheDocument()
  })

  it('sin sesión manda a /ingresar con la ruta de vuelta (y su query)', () => {
    renderizar(authFalso(), '/mis-turnos?alcance=pasados')
    expect(screen.getByText('ruta: /ingresar?volver=%2Fmis-turnos%3Falcance%3Dpasados')).toBeInTheDocument()
  })

  it('con sesión pero sin perfil completo manda a /completar-perfil', () => {
    const usuario = { ...usuarioDePrueba, perfilCompleto: false }
    renderizar(authFalso({ usuario, autenticado: true, perfilCompleto: false }), '/mis-turnos')
    expect(screen.getByText('ruta: /completar-perfil?volver=%2Fmis-turnos')).toBeInTheDocument()
  })

  it('con sesión y perfil completo muestra la pantalla', () => {
    renderizar(
      authFalso({ usuario: usuarioDePrueba, autenticado: true, perfilCompleto: true }),
      '/mis-turnos',
    )
    expect(screen.getByText('mis turnos')).toBeInTheDocument()
  })

  it('un DUENO con perfil completo también entra (el backend le devuelve sus turnos como cliente)', () => {
    const duenio = { ...usuarioDePrueba, rol: 'DUENO' as const, barberiaId: 9 }
    renderizar(
      authFalso({ usuario: duenio, rol: 'DUENO', barberiaId: 9, autenticado: true, perfilCompleto: true }),
      '/mis-turnos',
    )
    expect(screen.getByText('mis turnos')).toBeInTheDocument()
  })
})
