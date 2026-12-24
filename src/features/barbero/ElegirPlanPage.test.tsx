import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CodigoPlan, SuscripcionResponse } from '../../api/types'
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

const radio = (nombre: string) => screen.getByRole('radio', { name: nombre })

/** El elegido lleva el borde dorado y el botón lo nombra; el otro, la tarjeta normal. */
function esperarElegido(elegido: 'Pro' | 'Básico') {
  const otro = elegido === 'Pro' ? 'Básico' : 'Pro'
  expect(radio(`Plan ${elegido}`)).toBeChecked()
  expect(radio(`Plan ${elegido}`)).toHaveClass('border-oro!')
  expect(radio(`Plan ${otro}`)).not.toBeChecked()
  expect(radio(`Plan ${otro}`)).not.toHaveClass('border-oro!')
  const pagar = screen.getByRole('button', { name: `Suscribirme al plan ${elegido}` })
  expect(pagar).toBeDisabled()
  expect(pagar).toHaveAccessibleDescription('Muy pronto vas a poder pagar desde acá')
}

describe('ElegirPlanPage: selección', () => {
  it.each<[string, Partial<SuscripcionResponse>, 'Pro' | 'Básico']>([
    ['activo en Básico', { estado: 'ACTIVA', codigoPlan: 'BASICO' }, 'Básico'],
    ['activo en Pro', { estado: 'ACTIVA', codigoPlan: 'PRO' }, 'Pro'],
    ['en prueba', { estado: 'PRUEBA', codigoPlan: 'BASICO' }, 'Pro'],
    ['sin código de plan', { estado: 'ACTIVA', codigoPlan: undefined }, 'Pro'],
  ])('arranca elegido según la suscripción: %s', async (_, datos, elegido) => {
    simular({ suscripcion: () => json(200, suscripcionDePrueba(datos)) })
    renderizar()
    await screen.findByRole('button', { name: `Suscribirme al plan ${elegido}` })
    expect(screen.getByRole('radiogroup', { name: 'Elegí tu plan' })).toBeInTheDocument()
    esperarElegido(elegido)
  })

  it('se elige con click; "Recomendado" y "Tu plan" no se mueven', async () => {
    simular({ suscripcion: () => json(200, suscripcionDePrueba({ estado: 'ACTIVA' })) })
    renderizar()
    await screen.findByText('Tu plan')

    await userEvent.click(radio('Plan Básico'))
    esperarElegido('Básico')
    expect(within(radio('Plan Pro')).getByText('Recomendado')).toBeInTheDocument()
    expect(within(radio('Plan Pro')).getByText('Tu plan')).toBeInTheDocument()

    await userEvent.click(within(radio('Plan Pro')).getByText('Estadísticas del mes'))
    esperarElegido('Pro')
  })

  it('se elige con las flechas: Tab entra al elegido y el foco acompaña', async () => {
    simular()
    renderizar()
    await screen.findByText('Tu plan')

    radio('Plan Pro').focus()
    expect(radio('Plan Pro')).toHaveAttribute('tabindex', '0')
    expect(radio('Plan Básico')).toHaveAttribute('tabindex', '-1')

    await userEvent.keyboard('{ArrowDown}')
    esperarElegido('Básico')
    expect(radio('Plan Básico')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    esperarElegido('Pro')
    expect(radio('Plan Pro')).toHaveFocus()
  })

  it('el precio y lo que incluye quedan en la descripción del radio', async () => {
    simular()
    renderizar()
    expect(await screen.findByRole('radio', { name: 'Plan Básico' })).toHaveAccessibleDescription(
      /24\.000\s*\/ mes.*Agenda/,
    )
  })
})

describe('ElegirPlanPage', () => {
  it('muestra Pro primero y recomendado, y después Básico, con precio y lo que incluye cada uno', async () => {
    simular()
    renderizar()

    const [pro, basico, ...otros] = await screen.findAllByRole('radio')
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
    expect(within(screen.getByRole('radio', { name: actual })).getByText('Tu plan')).toBeInTheDocument()
    expect(within(screen.getByRole('radio', { name: otro })).queryByText('Tu plan')).not.toBeInTheDocument()
  })

  it('el botón de suscribirse está deshabilitado', async () => {
    simular()
    renderizar()

    const pagar = await screen.findByRole('button', { name: 'Suscribirme al plan Pro' })
    expect(pagar).toBeDisabled()
    expect(pagar).toHaveAccessibleDescription('Muy pronto vas a poder pagar desde acá')
  })

  it('vuelve a Mi plan', async () => {
    simular()
    renderizar()
    await screen.findByRole('radio', { name: 'Plan Pro' })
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
    expect(await screen.findByRole('radio', { name: 'Plan Pro' })).toBeInTheDocument()
  })

  it('si falla solo la suscripción, los planes se ven igual, sin "Tu plan"', async () => {
    simular({ suscripcion: () => problema(500) })
    renderizar()

    expect(await screen.findAllByRole('radio')).toHaveLength(2)
    expect(screen.queryByText('Tu plan')).not.toBeInTheDocument()
    esperarElegido('Pro')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
