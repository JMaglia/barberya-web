import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { MeResponse } from '../../../api/types'
import { clearToken, getToken } from '../../../api/tokenStore'
import { AuthProvider } from '../../../auth/AuthProvider'
import { RequireCliente } from '../../../auth/RequireCliente'
import { ToastProvider } from '../../../components/ui'
import { limpiarDispositivo, simularDispositivo, UA } from '../../../test/dispositivo'
import {
  authFalso,
  json,
  problema,
  renderConRutas,
  rutaActual,
  simularFetch,
  tokenDePrueba,
  usuarioDePrueba,
} from '../../../test/renderConRutas'
import { MiCuentaPage } from './MiCuentaPage'

afterEach(() => {
  vi.unstubAllGlobals()
  clearToken()
})

const usuario: MeResponse = { ...usuarioDePrueba, apellido: 'Pérez' }

function renderizar(auth = authFalso({ usuario, autenticado: true, perfilCompleto: true })) {
  return renderConRutas(<MiCuentaPage />, { ruta: '/mi-cuenta', auth })
}

describe('MiCuentaPage', () => {
  it('muestra los datos, con atrás a Mis turnos', async () => {
    renderizar()

    expect(screen.getByRole('heading', { name: 'Mi cuenta' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver' })).toHaveAttribute('href', '/mis-turnos')
    const datos = screen.getByRole('region', { name: 'Mis datos' })
    expect(datos).toHaveTextContent('Lucas Pérez')
    expect(datos).toHaveTextContent('11 5555 5555')
    expect(datos).toHaveTextContent('lucas@example.com')
    // Nada de lo que no existe para el cliente.
    expect(screen.queryByText(/contraseña|Recordatorios|Instagram/i)).not.toBeInTheDocument()
  })

  it('editar: valida igual que completar el perfil, hace el PATCH y avisa', async () => {
    const actualizado: MeResponse = { ...usuario, nombre: 'Lucas M.', telefono: '11 4444 4444' }
    const fetchMock = simularFetch((url, metodo) =>
      metodo === 'PATCH' && url.endsWith('/api/v1/me') ? json(200, actualizado) : problema(500),
    )
    renderizar()

    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    const modal = await screen.findByRole('dialog', { name: 'Editar mis datos' })
    const celular = within(modal).getByLabelText('Celular')

    await userEvent.clear(celular)
    await userEvent.type(celular, 'abc')
    await userEvent.click(within(modal).getByRole('button', { name: 'Guardar' }))
    expect(await within(modal).findByText('El celular no es válido')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()

    await userEvent.clear(within(modal).getByLabelText('Nombre'))
    await userEvent.type(within(modal).getByLabelText('Nombre'), 'Lucas M.')
    await userEvent.clear(celular)
    await userEvent.type(celular, '11 4444 4444')
    await userEvent.click(within(modal).getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Guardamos tus datos')).toBeInTheDocument()
    const [, init] = fetchMock.mock.calls[0]
    expect(JSON.parse(String(init?.body))).toEqual({
      nombre: 'Lucas M.',
      telefono: '11 4444 4444',
      apellido: 'Pérez',
    })
  })

  it('editar: los errores del back quedan en los campos', async () => {
    simularFetch(() =>
      problema(400, { detail: 'Revisá los datos', errores: { telefono: 'El celular no es válido' } }),
    )
    renderizar()

    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    const modal = await screen.findByRole('dialog', { name: 'Editar mis datos' })
    await userEvent.click(within(modal).getByRole('button', { name: 'Guardar' }))

    expect(await within(modal).findByText('El celular no es válido')).toBeInTheDocument()
  })

  it('cerrar sesión llama al logout y va al inicio', async () => {
    const logout = vi.fn(() => Promise.resolve())
    renderizar(authFalso({ usuario, autenticado: true, perfilCompleto: true, logout }))

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(await rutaActual()).toBe('/')
    await waitFor(() => expect(logout).toHaveBeenCalledTimes(1))
  })
})

/** Muestra la ruta actual. */
function Ruta() {
  const location = useLocation()
  return <p data-testid="ruta">{location.pathname + location.search}</p>
}

describe('MiCuentaPage con la sesión de verdad', () => {
  it('al cerrar sesión queda sin sesión: hace el logout, va a / y Mis turnos pide ingresar', async () => {
    const fetchMock = simularFetch((url, metodo) => {
      if (url.endsWith('/api/v1/auth/refresh')) return json(200, tokenDePrueba)
      if (url.endsWith('/api/v1/me')) return json(200, usuario)
      if (metodo === 'POST' && url.endsWith('/api/v1/auth/logout')) return new Response(null, { status: 204 })
      return problema(500)
    })
    const router = createMemoryRouter(
      [
        {
          element: <RequireCliente />,
          children: [
            { path: '/mi-cuenta', element: <MiCuentaPage /> },
            { path: '/mis-turnos', element: <p>Mis turnos</p> },
          ],
        },
        { path: '*', element: <Ruta /> },
      ],
      { initialEntries: ['/mi-cuenta'] },
    )
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>,
    )

    const cerrar = await screen.findByRole('button', { name: 'Cerrar sesión' })
    const visitadas: string[] = []
    const desuscribir = router.subscribe((estado) => visitadas.push(estado.location.pathname))
    await userEvent.click(cerrar)

    // Va directo a / (sin pasar por /ingresar) y la sesión queda cerrada.
    await waitFor(() => expect(getToken()).toBeNull())
    expect(router.state.location.pathname).toBe('/')
    expect(
      fetchMock.mock.calls.some(([u, init]) => String(u).endsWith('/auth/logout') && init?.method === 'POST'),
    ).toBe(true)
    expect(queryClient.getQueryData(['me'])).toBeUndefined()
    expect(visitadas).not.toContain('/ingresar')
    desuscribir()

    await router.navigate('/mis-turnos')
    await waitFor(() => expect(screen.getByTestId('ruta').textContent).toMatch(/^\/ingresar\?volver=/))
  })
})

describe('MiCuentaPage: Agregar a inicio', () => {
  afterEach(limpiarDispositivo)

  it.each([
    ['celular', UA.iphone, /Tocá Compartir/],
    ['compu', UA.windows, /desde el celular/],
  ])('en %s abre la guía', async (_nombre, ua, texto) => {
    simularDispositivo(ua)
    renderizar()
    await userEvent.click(screen.getByRole('button', { name: 'Agregar a inicio' }))
    expect(screen.getByRole('dialog', { name: 'Agregar a inicio' })).toHaveTextContent(texto)
  })

  it('abierta desde el ícono no está', () => {
    simularDispositivo(UA.iphone, { standalone: true })
    renderizar()
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Agregar a inicio' })).not.toBeInTheDocument()
  })
})
