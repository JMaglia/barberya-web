import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CodigoPlan } from '../../api/types'
import { authDuenio, json, problema, renderConRutas, simularFetch } from '../../test/renderConRutas'
import { ElegirPlanPage } from './ElegirPlanPage'
import { planesDePrueba, suscripcionDePrueba } from './estadisticasDePrueba'

afterEach(() => {
  vi.unstubAllGlobals()
})

function simular({
  planes = () => json(200, planesDePrueba()),
  suscripcion = () => json(200, suscripcionDePrueba()),
}: { planes?: () => Response; suscripcion?: () => Response } = {}) {
  return simularFetch((url) => {
    if (url.endsWith('/api/v1/planes')) return planes()
    if (url.endsWith('/api/v1/suscripcion')) return suscripcion()
    return json(404)
  })
}

const renderizar = () =>
  renderConRutas(<ElegirPlanPage />, { ruta: '/panel/plan/elegir', auth: authDuenio() })

const incluye = (plan: HTMLElement) =>
  within(plan)
    .getAllByRole('listitem')
    .map((li) => li.textContent)

describe('ElegirPlanPage', () => {
  it('muestra Pro primero y recomendado, y después Básico, con precio y lo que incluye cada uno', async () => {
    simular()
    renderizar()

    const [pro, basico, ...otros] = await screen.findAllByRole('group')
    expect(otros).toHaveLength(0)

    expect(pro).toHaveAccessibleName('Plan Pro')
    expect(within(pro).getByText('$ 40.000')).toBeInTheDocument()
    expect(within(pro).getByText('Recomendado')).toBeInTheDocument()
    expect(incluye(pro)).toEqual([
      'Reservas online',
      'Agenda',
      'Gestión de turnos',
      'Fichas de clientes',
      'Gastos fijos y variables',
      'Proveedores',
      'Categorías de gastos',
      'Estadísticas del mes',
    ])

    expect(basico).toHaveAccessibleName('Plan Básico')
    expect(within(basico).getByText('$ 24.000')).toBeInTheDocument()
    expect(within(basico).queryByText('Recomendado')).not.toBeInTheDocument()
    expect(incluye(basico)).toEqual(['Reservas online', 'Agenda', 'Gestión de turnos', 'Fichas de clientes'])
  })

  it.each<[CodigoPlan, string, string]>([
    ['PRO', 'Plan Pro', 'Plan Básico'],
    ['BASICO', 'Plan Básico', 'Plan Pro'],
  ])('con %s marca "Tu plan" solo en el actual', async (codigoPlan, actual, otro) => {
    simular({ suscripcion: () => json(200, suscripcionDePrueba({ codigoPlan })) })
    renderizar()

    expect(await screen.findByText('Tu plan')).toBeInTheDocument()
    expect(within(screen.getByRole('group', { name: actual })).getByText('Tu plan')).toBeInTheDocument()
    expect(within(screen.getByRole('group', { name: otro })).queryByText('Tu plan')).not.toBeInTheDocument()
  })

  it('el botón de suscribirse está deshabilitado', async () => {
    simular()
    renderizar()

    const pagar = await screen.findByRole('button', { name: 'Suscribirme' })
    expect(pagar).toBeDisabled()
    expect(pagar).toHaveAccessibleDescription('Muy pronto vas a poder pagar desde acá')
  })

  it('vuelve a Mi plan', async () => {
    simular()
    renderizar()
    await screen.findByRole('group', { name: 'Plan Pro' })
    expect(screen.getByRole('link', { name: 'Volver' })).toHaveAttribute('href', '/panel/plan')
  })

  it('si fallan los planes muestra el detail y deja reintentar', async () => {
    let fallar = true
    simular({
      planes: () => (fallar ? problema(500, { detail: 'Se cayó algo' }) : json(200, planesDePrueba())),
    })
    renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Se cayó algo')
    fallar = false
    await userEvent.click(screen.getByRole('button', { name: 'Probá de nuevo' }))
    expect(await screen.findByRole('group', { name: 'Plan Pro' })).toBeInTheDocument()
  })

  it('si falla solo la suscripción, los planes se ven igual, sin "Tu plan"', async () => {
    simular({ suscripcion: () => problema(500) })
    renderizar()

    expect(await screen.findAllByRole('group')).toHaveLength(2)
    expect(screen.queryByText('Tu plan')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
