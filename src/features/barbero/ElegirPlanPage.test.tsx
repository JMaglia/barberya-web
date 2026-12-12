import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, json, problema, renderConRutas, simularFetch } from '../../test/renderConRutas'
import { ElegirPlanPage } from './ElegirPlanPage'
import { suscripcionDePrueba } from './estadisticasDePrueba'

afterEach(() => {
  vi.unstubAllGlobals()
})

function simular(respuesta: () => Response) {
  return simularFetch((url) => (url.endsWith('/api/v1/suscripcion') ? respuesta() : json(404)))
}

const renderizar = () =>
  renderConRutas(<ElegirPlanPage />, { ruta: '/panel/plan/elegir', auth: authDuenio() })

describe('ElegirPlanPage', () => {
  it('muestra el plan del backend con su precio y el botón de pagar deshabilitado', async () => {
    simular(() => json(200, suscripcionDePrueba()))
    renderizar()

    const plan = await screen.findByRole('group', { name: 'Plan Independiente' })
    expect(within(plan).getByText('Independiente')).toBeInTheDocument()
    expect(within(plan).getByText('$ 9.900')).toBeInTheDocument()
    expect(within(plan).getByText('Tu plan')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Elegir plan' })).toBeInTheDocument()

    const pagar = screen.getByRole('button', { name: 'Suscribirme' })
    expect(pagar).toBeDisabled()
    expect(pagar).toHaveAccessibleDescription('Muy pronto vas a poder pagar desde acá')
  })

  it('vuelve a Mi plan', async () => {
    simular(() => json(200, suscripcionDePrueba()))
    renderizar()
    await screen.findByText('Independiente')
    expect(screen.getByRole('link', { name: 'Volver' })).toHaveAttribute('href', '/panel/plan')
  })

  it('si falla muestra el detail y deja reintentar', async () => {
    let fallar = true
    simular(() => (fallar ? problema(500, { detail: 'Se cayó algo' }) : json(200, suscripcionDePrueba())))
    renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Se cayó algo')
    fallar = false
    await userEvent.click(screen.getByRole('button', { name: 'Probá de nuevo' }))
    expect(await screen.findByText('Independiente')).toBeInTheDocument()
  })
})
