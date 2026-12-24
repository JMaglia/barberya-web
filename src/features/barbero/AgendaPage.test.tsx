import { focusManager } from '@tanstack/react-query'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, problema, renderConRutas } from '../../test/renderConRutas'
import { AgendaPage } from './AgendaPage'
import { AHORA, pedidosAgenda, simularAgenda, turnoAna, turnoJuan, turnoPedro } from './agendaDePrueba'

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
  it('muestra hoy en la zona de la barbería: turnos con hora, cliente, servicio, duración y estado', async () => {
    const fetchMock = simularAgenda()
    renderizar()

    const juan = await screen.findByRole('button', {
      // Ya terminó: el backend lo completa solo, nunca "Sin completar".
      name: '08:00, Juan Pérez, Corte, 30 min, Completado',
    })
    expect(juan).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Hoy' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '11:00, Ana Gómez, Barba, 45 min, Próximo' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^07:00, Pedro Ruiz, .*Completado$/ })).toBeInTheDocument()
    // El precio no va en la fila (está en el detalle).
    expect(juan).not.toHaveTextContent('$')
    // Total de confirmados y completados.
    expect(screen.getByText(/3 turnos · \$\s21\.000/)).toBeInTheDocument()
    // Pide la semana de hoy (lunes a domingo), sin cancelados.
    expect(pedidosAgenda(fetchMock)).toEqual([
      expect.stringMatching(/\/api\/v1\/agenda\?desde=2026-12-07&hasta=2026-12-13&incluirCancelados=false$/),
    ])
  })

  it('lleva a "Nuevo turno" (con el día que se ve) y a "Llegó sin turno"', async () => {
    simularAgenda()
    renderizar('/panel/agenda?dia=2026-12-11')

    expect(await screen.findByRole('link', { name: 'Nuevo turno' })).toHaveAttribute(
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

    await screen.findByRole('button', { name: /Juan Pérez/ })
    const filas = within(screen.getByRole('list', { name: 'Turnos del día' }))
      .getAllByRole('listitem')
      .map((fila) => fila.textContent)
    expect(filas).toEqual([
      expect.stringContaining('07:00'),
      expect.stringContaining('08:00'),
      '09:00Libre · 2 h',
      expect.stringContaining('11:00'),
      '11:45Libre · 3 h 15 min',
      '15:00Bloqueado · 15:00 a 16:00 · Trámite',
      '16:00Libre · 2 h',
    ])
  })

  it('un hueco libre abre Cargar turno con ese día y esa hora; el de ahora arranca en un horario redondo', async () => {
    vi.setSystemTime(new Date('2026-12-10T15:19:00Z')) // 12:19 en Buenos Aires
    simularAgenda()
    renderizar()

    expect(
      await screen.findByRole('link', { name: 'Cargar turno a las 12:30, libre 2 h 30 min' }),
    ).toHaveAttribute('href', '/panel/agenda/nuevo?dia=2026-12-10&hora=12:30')
  })

  it('marca el turno en curso en dorado y el cancelado atenuado', async () => {
    vi.setSystemTime(new Date('2026-12-10T11:10:00Z')) // 08:10: Juan está en el sillón
    simularAgenda({
      turnos: [
        turnoJuan(),
        { ...turnoAna(), estado: 'CANCELADO', canceladoPor: 'CLIENTE' },
        { ...turnoPedro(), estado: 'AUSENTE' },
      ],
    })
    renderizar('/panel/agenda?cancelados=1')

    const juan = await screen.findByRole('button', { name: /Juan Pérez.*En curso$/ })
    expect(within(juan).getByText('En curso')).toHaveClass('bg-oro')
    const ana = screen.getByRole('button', { name: /Ana Gómez.*Cancelado$/ })
    expect(ana).toHaveClass('opacity-80')
    expect(within(ana).getByText('Cancelado')).toHaveClass('text-aviso')
    expect(screen.getByRole('button', { name: /Pedro Ruiz.*No vino$/ })).not.toHaveClass('opacity-80')
  })

  it('no muestra los huecos de menos de 15 minutos; el de 15 sí', async () => {
    const turnoA = (inicio: string, fin: string, id: number) => ({
      ...turnoAna(),
      id,
      inicio: `2026-12-10T${inicio}:00-03:00`,
      fin: `2026-12-10T${fin}:00-03:00`,
    })
    // Libres: 9:00 a 11:00, 11:45 a 11:59 (14 min) y 12:30 a 12:45 (15 min).
    simularAgenda({
      turnos: [turnoAna(), turnoA('11:59', '12:30', 12), turnoA('12:45', '18:00', 13)],
      bloqueos: [],
    })
    renderizar()

    await screen.findByRole('link', { name: 'Cargar turno a las 09:00, libre 2 h' })
    expect(
      screen.getAllByRole('link', { name: /^Cargar turno a las/ }).map((l) => l.getAttribute('aria-label')),
    ).toEqual(['Cargar turno a las 09:00, libre 2 h', 'Cargar turno a las 12:30, libre 15 min'])
  })

  it('la tira elige el día sin volver a pedir la misma semana, y "Hoy" vuelve', async () => {
    const fetchMock = simularAgenda()
    const { router } = renderizar()

    await screen.findByRole('heading', { name: 'Hoy' })
    // Viendo hoy no hace falta volver.
    expect(screen.queryByRole('button', { name: 'Hoy' })).not.toBeInTheDocument()
    const tira = within(screen.getByRole('group', { name: 'Día de la semana' }))
    expect(tira.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Lun7',
      'Mar8',
      'Mié9',
      'Jue10',
      'Vie11',
      'Sáb12',
      'Dom13',
    ])
    expect(tira.getByRole('button', { name: 'Jue 10 dic' })).toHaveAttribute('aria-pressed', 'true')
    expect(tira.getByRole('button', { name: 'Jue 10 dic' })).toHaveClass('bg-oro')

    await userEvent.click(tira.getByRole('button', { name: 'Vie 11 dic' }))
    expect(await screen.findByRole('heading', { name: 'Mañana' })).toBeInTheDocument()
    expect(busqueda(router)).toBe('?dia=2026-12-11')
    expect(screen.getByRole('heading', { name: 'No hay turnos este día' })).toBeInTheDocument()
    expect(pedidosAgenda(fetchMock)).toHaveLength(1)

    expect(tira.getByRole('button', { name: 'Vie 11 dic' })).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(tira.getByRole('button', { name: 'Mié 9 dic' }))
    expect(await screen.findByRole('heading', { name: 'Ayer' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeInTheDocument()
    expect(busqueda(router)).toBe('')
    expect(screen.queryByRole('button', { name: 'Hoy' })).not.toBeInTheDocument()
  })

  it('las flechas pasan de semana y mantienen el día de la semana', async () => {
    const fetchMock = simularAgenda()
    const { router } = renderizar()

    await screen.findByRole('heading', { name: 'Hoy' })
    expect(screen.getByText('7 – 13 dic')).toHaveAttribute('aria-live', 'polite')
    await userEvent.click(screen.getByRole('button', { name: 'Semana siguiente' }))
    expect(screen.getByText('14 – 20 dic')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Jue 17 dic' })).toBeInTheDocument()
    expect(busqueda(router)).toBe('?dia=2026-12-17')
    expect(pedidosAgenda(fetchMock).at(-1)).toMatch(/desde=2026-12-14&hasta=2026-12-20/)

    await userEvent.click(screen.getByRole('button', { name: 'Semana anterior' }))
    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeInTheDocument()
  })

  it('deslizar la tira con el dedo cambia de semana sin elegir un día', async () => {
    simularAgenda()
    const { router } = renderizar()
    await screen.findByRole('heading', { name: 'Hoy' })
    const viernes = () =>
      within(screen.getByRole('group', { name: 'Día de la semana' })).getByRole('button', { name: /^Vie/ })
    /** El dedo va de (200, 100) a (200 + dx, 100 + dy) y suelta; algunos navegadores mandan igual el click. */
    function deslizar(dx: number, dy: number, pointerType = 'touch') {
      const dedo = { pointerId: 1, isPrimary: true, pointerType }
      const boton = viernes()
      fireEvent.pointerDown(boton, { ...dedo, clientX: 200, clientY: 100 })
      fireEvent.pointerUp(boton, { ...dedo, clientX: 200 + dx, clientY: 100 + dy })
    }

    deslizar(-80, 10)
    fireEvent.click(viernes())
    expect(busqueda(router)).toBe('?dia=2026-12-17')
    deslizar(80, 10)
    fireEvent.click(viernes())
    expect(busqueda(router)).toBe('')

    // Corto, en vertical o con el mouse no cambia nada.
    deslizar(-30, 0)
    deslizar(-60, 90)
    deslizar(-80, 0, 'mouse')
    expect(busqueda(router)).toBe('')
    // Y un toque común sigue eligiendo el día.
    await userEvent.click(viernes())
    expect(busqueda(router)).toBe('?dia=2026-12-11')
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

  it('mientras relee un día que estaba vacío (ej. al volver de cargar un turno) no muestra el vacío', async () => {
    simularAgenda({ turnos: [] })
    renderizar()
    expect(await screen.findByText('Sin turnos')).toBeInTheDocument()

    // La relectura trae los turnos, pero tarda: la agenda queda esperando.
    let liberar!: () => void
    const espera = new Promise<void>((resolve) => (liberar = resolve))
    const conTurnos = simularAgenda()
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        if (String(input).includes('/api/v1/agenda')) await espera
        return conTurnos(input, init)
      }),
    )
    act(() => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })

    try {
      await waitFor(() => expect(screen.queryByText('Sin turnos')).not.toBeInTheDocument())
      expect(screen.getByRole('status')).toHaveTextContent('Cargando')
      expect(screen.queryByText(/^Libre/)).not.toBeInTheDocument()

      liberar()
      expect(await screen.findByRole('button', { name: /Juan Pérez/ })).toBeInTheDocument()
    } finally {
      focusManager.setFocused(undefined)
    }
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
    expect(screen.getByText('7 – 13 dic')).toBeInTheDocument()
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
    expect(screen.getByText('14 – 20 dic')).toBeInTheDocument()
    expect(pedidosAgenda(fetchMock).at(-1)).toMatch(/desde=2026-12-14&hasta=2026-12-20/)
  })

  it('"Hoy" aparece solo si la semana no es la de hoy, y vuelve sin salir de la vista', async () => {
    simularAgenda()
    // Otro día, pero de esta semana.
    const { router } = renderizar('/panel/agenda?vista=semana&dia=2026-12-11')

    await screen.findByRole('list', { name: 'Días de la semana' })
    expect(screen.queryByRole('button', { name: 'Hoy' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Semana anterior' }))
    expect(screen.getByText('30 nov – 6 dic')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(screen.getByText('7 – 13 dic')).toBeInTheDocument()
    expect(busqueda(router)).toBe('?vista=semana')
    expect(screen.queryByRole('button', { name: 'Hoy' })).not.toBeInTheDocument()
  })
})
