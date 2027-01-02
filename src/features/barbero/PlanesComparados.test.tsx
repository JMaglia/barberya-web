import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SuscripcionResponse } from '../../api/types'
import {
  authDuenio,
  json,
  renderConRutas,
  rutaActual,
  simularFetch,
  urlsPedidas,
} from '../../test/renderConRutas'
import { ElegirPlanPage } from './ElegirPlanPage'
import { planesDePrueba, suscripcionDePrueba } from './estadisticasDePrueba'
import { PlanPage } from './PlanPage'

afterEach(() => vi.unstubAllGlobals())

const simular = (datos: Partial<SuscripcionResponse> = {}) =>
  simularFetch((url) => {
    if (url.endsWith('/api/v1/planes')) return json(200, planesDePrueba())
    if (url.endsWith('/api/v1/suscripcion')) return json(200, suscripcionDePrueba(datos))
    return json(404)
  })

const renderizar = () => renderConRutas(<PlanPage />, { ruta: '/panel/plan', auth: authDuenio() })
const plan = (nombre: string) => screen.findByRole('group', { name: `Plan ${nombre}` })
const funciones = (tarjeta: HTMLElement) =>
  within(tarjeta)
    .getAllByRole('listitem')
    .map((li) => li.textContent)

describe('Mi plan: los dos planes', () => {
  it('muestra Básico y Pro con su precio; en gris lo que Básico no incluye', async () => {
    simular()
    renderizar()

    const basico = await plan('Básico')
    expect(within(basico).getByText('$ 24.000')).toBeInTheDocument()
    expect(funciones(basico)).toEqual([
      'Reservas online',
      'Agenda',
      'Gestión de turnos',
      'Fichas de clientes',
      'No incluye: Gastos fijos y variables',
      'No incluye: Proveedores',
      'No incluye: Categorías de gastos',
      'No incluye: Estadísticas del mes',
    ])
    const pro = await plan('Pro')
    expect(within(pro).getByText('$ 40.000')).toBeInTheDocument()
    expect(funciones(pro)).toHaveLength(8)
    expect(within(pro).queryByText(/No incluye/)).not.toBeInTheDocument()
    expect(
      screen.getByText(
        'Sin comisión por reserva · Pronto vas a poder pagar con Mercado Pago · Cancelás cuando quieras',
      ),
    ).toBeInTheDocument()
  })

  it.each([
    ['PRO', 'Pro', 'Básico'],
    ['BASICO', 'Básico', 'Pro'],
  ] as const)(
    'con %s, "Tu plan", el borde y el botón dorados van solo en el actual',
    async (codigoPlan, actual, otro) => {
      simular({ codigoPlan })
      renderizar()

      const tarjeta = await plan(actual)
      expect(within(tarjeta).getByText('Tu plan')).toBeInTheDocument()
      expect(within(tarjeta).getByText('En prueba')).toBeInTheDocument()
      expect(tarjeta).toHaveClass('border-oro!')
      expect(within(tarjeta).getByRole('link')).toHaveClass('bg-oro')

      const laOtra = await plan(otro)
      expect(within(laOtra).queryByText('Tu plan')).not.toBeInTheDocument()
      expect(within(laOtra).queryByText('En prueba')).not.toBeInTheDocument()
      expect(laOtra).not.toHaveClass('border-oro!')
      expect(within(laOtra).getByRole('link')).not.toHaveClass('bg-oro')
    },
  )

  it('en prueba, el aviso con los días y la fecha', async () => {
    simular({ fechaFin: '2026-12-16', diasRestantes: 4 })
    renderizar()
    const aviso = await screen.findByText('Te quedan 4 días de prueba')
    expect(aviso.closest('[role="status"]')).toHaveTextContent(
      'Tu prueba termina el miércoles 16 de diciembre',
    )
  })

  it('activa: sin aviso ni "En prueba"; el vencimiento va en la tarjeta', async () => {
    simular({ estado: 'ACTIVA', fechaFin: '2027-01-10', diasRestantes: 29 })
    renderizar()
    const pro = await plan('Pro')
    expect(within(pro).getByText('Activa')).toBeInTheDocument()
    expect(within(pro).getByText('Tu plan vence el domingo 10 de enero')).toBeInTheDocument()
    expect(screen.queryByText(/prueba/i)).not.toBeInTheDocument()
  })

  it('vencida: la pantalla de siempre, sin pedir los planes', async () => {
    const fetchMock = simular({ estado: 'VENCIDA' })
    renderizar()
    expect(await screen.findByRole('heading', { name: 'Tu suscripción venció' })).toBeInTheDocument()
    expect(urlsPedidas(fetchMock).some((url) => url.endsWith('/api/v1/planes'))).toBe(false)
  })

  it('cada botón lleva a Elegir plan con ese plan', async () => {
    simular()
    renderizar()
    expect(await screen.findByRole('link', { name: 'Elegir plan Pro' })).toHaveAttribute(
      'href',
      '/panel/plan/elegir?plan=PRO',
    )
    await userEvent.click(screen.getByRole('link', { name: 'Elegir plan Básico' }))
    expect(await rutaActual()).toBe('/panel/plan/elegir?plan=BASICO')
  })
})

describe('Elegir plan con ?plan=', () => {
  const elegir = (query: string) =>
    renderConRutas(<ElegirPlanPage />, { ruta: `/panel/plan/elegir${query}`, auth: authDuenio() })

  it.each([
    ['?plan=BASICO', 'Básico'],
    ['?plan=PRO', 'Pro'],
    ['?plan=OTRO', 'Pro'],
    ['', 'Pro'],
  ])('en prueba, con "%s" arranca elegido %s', async (query, elegido) => {
    simular({ codigoPlan: 'BASICO' })
    elegir(query)
    expect(await screen.findByRole('radio', { name: `Plan ${elegido}` })).toBeChecked()
    expect(screen.getByRole('button', { name: `Suscribirme al plan ${elegido}` })).toBeDisabled()
  })

  it('se puede cambiar por el otro', async () => {
    simular()
    elegir('?plan=BASICO')
    await userEvent.click(await screen.findByRole('radio', { name: 'Plan Pro' }))
    expect(screen.getByRole('radio', { name: 'Plan Pro' })).toBeChecked()
  })
})
