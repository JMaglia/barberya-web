import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, problema, renderConRutas } from '../../test/renderConRutas'
import { AgendaPage } from './AgendaPage'
import { AHORA, pedidosAgenda, simularAgenda } from './agendaDePrueba'

// Solo se fija Date: los timers siguen siendo reales (toasts, user-event).
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AHORA)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function renderizar(ruta = '/panel/agenda') {
  return renderConRutas(<AgendaPage />, { ruta, path: '/panel/agenda', auth: authDuenio() })
}

const busqueda = (router: ReturnType<typeof renderizar>['router']) => router.state.location.search

describe('AgendaPage: día', () => {
  it('muestra hoy en la zona de la barbería: turnos con hora, cliente, servicio, precio y estado', async () => {
    const fetchMock = simularAgenda()
    renderizar()

    const juan = await screen.findByRole('button', {
      name: /^08:00, Juan Pérez, Corte, \$\s8\.000, Confirmado$/,
    })
    expect(juan).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Hoy' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /^11:00, Ana Gómez, Barba, \$\s5\.000, Confirmado$/ }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^07:00, Pedro Ruiz, .*Completado$/ })).toBeInTheDocument()
    // Total de confirmados y completados.
    expect(screen.getByText(/3 turnos · \$\s21\.000/)).toBeInTheDocument()
    // Pide la semana de hoy (lunes a domingo), sin cancelados.
    expect(pedidosAgenda(fetchMock)).toEqual([
      expect.stringMatching(/\/api\/v1\/agenda\?desde=2026-12-07&hasta=2026-12-13&incluirCancelados=false$/),
    ])
  })

  it('lleva a cargar turno (con el día que se ve) y a "Llegó sin turno"', async () => {
    simularAgenda()
    renderizar('/panel/agenda?dia=2026-12-11')

    expect(await screen.findByRole('link', { name: 'Cargar turno' })).toHaveAttribute(
      'href',
      '/panel/agenda/nuevo?dia=2026-12-11',
    )
    expect(screen.getByRole('link', { name: 'Llegó sin turno' })).toHaveAttribute(
      'href',
      '/panel/agenda/sin-turno',
    )
  })

  it('ordena por hora turnos, huecos libres (desde ahora) y bloqueos', async () => {
    simularAgenda()
    renderizar()

    await screen.findByText('Libre · 09:00 a 11:00')
    const filas = within(screen.getByRole('list', { name: 'Turnos del día' }))
      .getAllByRole('listitem')
      .map((fila) => fila.textContent)
    expect(filas).toEqual([
      expect.stringContaining('07:00'),
      expect.stringContaining('08:00'),
      'Libre · 09:00 a 11:00',
      expect.stringContaining('11:00'),
      'Libre · 11:45 a 15:00',
      'Bloqueado · 15:00 a 16:00 · Trámite',
      'Libre · 16:00 a 18:00',
    ])
  })

  it('navega de a un día sin volver a pedir la misma semana, y "Hoy" vuelve', async () => {
    const fetchMock = simularAgenda()
    const { router } = renderizar()

    await screen.findByRole('heading', { name: 'Hoy' })
    await userEvent.click(screen.getByRole('button', { name: 'Día siguiente' }))
    expect(await screen.findByRole('heading', { name: 'Mañana' })).toBeInTheDocument()
    expect(busqueda(router)).toBe('?dia=2026-12-11')
    expect(screen.getByRole('heading', { name: 'No hay turnos este día' })).toBeInTheDocument()
    expect(pedidosAgenda(fetchMock)).toHaveLength(1)

    await userEvent.click(screen.getByRole('button', { name: 'Día anterior' }))
    await userEvent.click(screen.getByRole('button', { name: 'Día anterior' }))
    expect(await screen.findByRole('heading', { name: 'Ayer' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeInTheDocument()
    expect(busqueda(router)).toBe('')
    expect(screen.queryByRole('button', { name: 'Hoy' })).not.toBeInTheDocument()
  })

  it('abre el día de la URL y pide su semana', async () => {
    const fetchMock = simularAgenda()
    renderizar('/panel/agenda?dia=2026-12-15')

    expect(await screen.findByRole('heading', { name: 'Mar 15 dic' })).toBeInTheDocument()
    expect(pedidosAgenda(fetchMock)[0]).toMatch(/desde=2026-12-14&hasta=2026-12-20/)
  })

  it('"Ver cancelados" pide la agenda con incluirCancelados=true', async () => {
    const fetchMock = simularAgenda()
    const { router } = renderizar()

    await userEvent.click(await screen.findByRole('switch', { name: 'Ver cancelados' }))
    await waitFor(() => expect(pedidosAgenda(fetchMock).at(-1)).toMatch(/incluirCancelados=true$/))
    expect(busqueda(router)).toBe('?cancelados=1')
  })

  it('si falla la agenda muestra el detail y "Probá de nuevo" la vuelve a pedir', async () => {
    let falla = true
    simularAgenda({
      agenda: () => (falla ? problema(500, { detail: 'Se cayó el servidor' }) : undefined),
    })
    renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Se cayó el servidor')
    falla = false
    await userEvent.click(screen.getByRole('button', { name: 'Probá de nuevo' }))
    expect(await screen.findByRole('button', { name: /Juan Pérez/ })).toBeInTheDocument()
  })
})

describe('AgendaPage: semana', () => {
  it('muestra los 7 días con cantidad y total; un día lleva a su vista', async () => {
    simularAgenda()
    const { router } = renderizar()

    await screen.findByRole('heading', { name: 'Hoy' })
    await userEvent.click(screen.getByRole('button', { name: 'Semana' }))
    expect(await screen.findByRole('heading', { name: '7 dic al 13 dic' })).toBeInTheDocument()
    const dias = within(screen.getByRole('list', { name: 'Días de la semana' })).getAllByRole('button')
    expect(dias).toHaveLength(7)
    expect(
      screen.getByRole('button', { name: /^Jue 10 dic \(hoy\): 3 turnos · \$\s21\.000, con bloqueos$/ }),
    ).toBeInTheDocument()
    expect(busqueda(router)).toBe('?vista=semana')

    await userEvent.click(screen.getByRole('button', { name: 'Lun 7 dic: Sin turnos' }))
    expect(await screen.findByRole('heading', { name: 'Lun 7 dic' })).toBeInTheDocument()
    expect(busqueda(router)).toBe('?dia=2026-12-07')
  })

  it('"Semana siguiente" pide la semana que viene', async () => {
    const fetchMock = simularAgenda()
    renderizar('/panel/agenda?vista=semana')

    await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }))
    expect(await screen.findByRole('heading', { name: '14 dic al 20 dic' })).toBeInTheDocument()
    expect(pedidosAgenda(fetchMock).at(-1)).toMatch(/desde=2026-12-14&hasta=2026-12-20/)
  })
})
