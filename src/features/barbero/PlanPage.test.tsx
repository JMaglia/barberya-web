import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../../auth/AuthContext'
import { ToastProvider } from '../../components/ui'
import { RaizLayout } from '../../routes/RaizLayout'
import {
  authDuenio,
  json,
  problema,
  renderConRutas,
  rutaActual,
  simularFetch,
  urlsPedidas,
} from '../../test/renderConRutas'
import { planesDePrueba, suscripcionDePrueba } from './estadisticasDePrueba'
import { PanelInicioPage } from './PanelInicioPage'
import { PlanPage } from './PlanPage'

afterEach(() => {
  vi.unstubAllGlobals()
})

function simular(respuesta: () => Response) {
  return simularFetch((url) => (url.endsWith('/api/v1/suscripcion') ? respuesta() : json(404)))
}

const renderizar = () => renderConRutas(<PlanPage />, { ruta: '/panel/plan', auth: authDuenio() })

describe('PlanPage', () => {
  it('en prueba: plan, precio por mes, días que quedan, fin de la prueba y "Elegir plan"', async () => {
    simular(() => json(200, suscripcionDePrueba({ fechaFin: '2026-12-16', diasRestantes: 4 })))
    renderizar()

    expect(await screen.findByText('Pro')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Mi plan' })).toBeInTheDocument()
    expect(screen.getByText('En prueba')).toBeInTheDocument()
    expect(screen.getByText('$ 40.000')).toBeInTheDocument()
    expect(screen.getByText('/ mes')).toBeInTheDocument()
    expect(screen.getByText('Te quedan 4 días de prueba')).toBeInTheDocument()
    expect(screen.getByText('Tu prueba termina el miércoles 16 de diciembre')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'Elegir plan' }))
    expect(await rutaActual()).toBe('/panel/plan/elegir')
  })

  it('muestra el nombre del plan según codigoPlan y lo que incluye', async () => {
    const [basico] = planesDePrueba()
    simular(() =>
      json(
        200,
        suscripcionDePrueba({
          plan: 'Nombre viejo',
          precioMensual: basico.precioMensual,
          codigoPlan: 'BASICO',
          funciones: basico.funciones,
        }),
      ),
    )
    renderizar()

    expect(await screen.findByText('Básico')).toBeInTheDocument()
    expect(screen.queryByText('Nombre viejo')).not.toBeInTheDocument()
    const incluye = within(screen.getByRole('list', { name: 'Qué incluye' })).getAllByRole('listitem')
    expect(incluye.map((li) => li.textContent)).toEqual([
      'Reservas online',
      'Agenda',
      'Gestión de turnos',
      'Fichas de clientes',
    ])
  })

  it('el último día de prueba lo dice así', async () => {
    simular(() => json(200, suscripcionDePrueba({ diasRestantes: 0 })))
    renderizar()
    expect(await screen.findByText('Hoy es el último día de tu prueba')).toBeInTheDocument()
  })

  it('activa: sin días de prueba, con el vencimiento y "Cambiar plan"', async () => {
    simular(() =>
      json(200, suscripcionDePrueba({ estado: 'ACTIVA', fechaFin: '2027-01-10', diasRestantes: 29 })),
    )
    renderizar()

    expect(await screen.findByText('Activa')).toBeInTheDocument()
    expect(screen.queryByText(/días de prueba/)).not.toBeInTheDocument()
    expect(screen.getByText('Tu plan vence el domingo 10 de enero')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cambiar plan' })).toHaveAttribute('href', '/panel/plan/elegir')
  })

  it('activa sin fecha de fin: no muestra fecha', async () => {
    simular(() => json(200, suscripcionDePrueba({ estado: 'ACTIVA', fechaFin: null, diasRestantes: 0 })))
    renderizar()

    expect(await screen.findByText('Activa')).toBeInTheDocument()
    expect(screen.queryByText(/vence el/)).not.toBeInTheDocument()
  })

  it('vencida: muestra la pantalla de vencida, qué pasa con los clientes y "Elegir plan"', async () => {
    simular(() =>
      json(200, suscripcionDePrueba({ estado: 'VENCIDA', fechaFin: '2026-12-01', diasRestantes: 0 })),
    )
    renderizar()

    expect(await screen.findByRole('heading', { name: 'Tu suscripción venció' })).toBeInTheDocument()
    expect(screen.getByText('Venció el martes 1 de diciembre')).toBeInTheDocument()
    expect(
      screen.getByText('Mientras tanto, tus clientes no pueden reservar online. Tu página sigue visible.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Elegir plan' })).toHaveAttribute('href', '/panel/plan/elegir')
    expect(screen.queryByText('Pro')).not.toBeInTheDocument()
  })

  it('cancelada: también la pantalla de vencida', async () => {
    simular(() => json(200, suscripcionDePrueba({ estado: 'CANCELADA', diasRestantes: 0 })))
    renderizar()

    expect(await screen.findByRole('heading', { name: 'Tu suscripción está cancelada' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Elegir plan' })).toBeInTheDocument()
  })

  it('si falla muestra el detail y "Probá de nuevo" vuelve a pedir', async () => {
    let fallar = true
    const fetchMock = simular(() =>
      fallar ? problema(500, { detail: 'Se cayó algo' }) : json(200, suscripcionDePrueba()),
    )
    renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Se cayó algo')
    fallar = false
    await userEvent.click(screen.getByRole('button', { name: 'Probá de nuevo' }))
    expect(await screen.findByText('Pro')).toBeInTheDocument()
    expect(urlsPedidas(fetchMock).filter((url) => url.endsWith('/api/v1/suscripcion'))).toHaveLength(2)
  })

  it('un 404 (sin suscripción) muestra el detail del backend', async () => {
    simular(() => problema(404, { detail: 'No encontramos tu suscripción' }))
    renderizar()
    expect(await screen.findByRole('alert')).toHaveTextContent('No encontramos tu suscripción')
  })

  it('un 429 deshabilita el reintento mientras dura la espera', async () => {
    simular(() => problema(429, { detail: 'Demasiados intentos' }, { 'Retry-After': '30' }))
    renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Demasiados intentos')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^Probá de nuevo en 0:\d\d$/ })).toBeDisabled(),
    )
  })
})

describe('402 SUSCRIPCION_VENCIDA', () => {
  it('un pedido del panel con 402 lleva a /panel/plan y muestra la pantalla de vencida', async () => {
    simularFetch((url) => {
      if (url.endsWith('/api/v1/suscripcion')) {
        return json(200, suscripcionDePrueba({ estado: 'VENCIDA', fechaFin: '2026-12-01', diasRestantes: 0 }))
      }
      return problema(402, {
        title: 'Suscripción vencida',
        detail: 'Tu suscripción venció. Renovala para seguir usando BarberYA',
        codigo: 'SUSCRIPCION_VENCIDA',
      })
    })
    const router = createMemoryRouter(
      [
        {
          element: <RaizLayout />,
          children: [
            { path: 'panel', element: <PanelInicioPage /> },
            { path: 'panel/plan', element: <PlanPage /> },
          ],
        },
      ],
      { initialEntries: ['/panel'] },
    )
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthContext.Provider value={authDuenio()}>
            <RouterProvider router={router} />
          </AuthContext.Provider>
        </ToastProvider>
      </QueryClientProvider>,
    )

    expect(await screen.findByRole('heading', { name: 'Tu suscripción venció' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/panel/plan')
  })
})
