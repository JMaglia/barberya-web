import { focusManager } from '@tanstack/react-query'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, json, problema, renderConRutas } from '../../test/renderConRutas'
import { simularVentana } from '../../test/ventana'
import { AgendaPage } from './AgendaPage'
import {
  AHORA,
  bloqueoTramite,
  franjasDePrueba,
  pedidosAgenda,
  simularAgenda,
  turnoAna,
  turnoJuan,
  turnoPedro,
} from './agendaDePrueba'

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

/** La tira de días del mes. */
const tira = () => within(screen.getByRole('group', { name: 'Días del mes' }))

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
    // Todo diciembre y nada de otros meses.
    const dias = tira().getAllByRole('button')
    expect(dias).toHaveLength(31)
    expect(dias.every((b) => b.getAttribute('aria-label')?.endsWith(' dic'))).toBe(true)
    expect(dias[0]).toHaveTextContent('Mar1')
    expect(dias[30]).toHaveTextContent('Jue31')
    expect(dias.filter((b) => b.getAttribute('aria-pressed') === 'true')).toEqual([dias[9]])
    expect(dias.filter((b) => b.getAttribute('aria-current') === 'date')).toEqual([dias[9]])
    expect(tira().getByRole('button', { name: 'Jue 10 dic' })).toHaveAttribute('aria-pressed', 'true')
    expect(tira().getByRole('button', { name: 'Jue 10 dic' })).toHaveClass('bg-oro')

    await userEvent.click(tira().getByRole('button', { name: 'Vie 11 dic' }))
    expect(await screen.findByRole('heading', { name: 'Mañana' })).toBeInTheDocument()
    expect(busqueda(router)).toBe('?dia=2026-12-11')
    expect(screen.getByRole('heading', { name: 'No hay turnos este día' })).toBeInTheDocument()
    expect(pedidosAgenda(fetchMock)).toHaveLength(1)

    expect(tira().getByRole('button', { name: 'Vie 11 dic' })).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(tira().getByRole('button', { name: 'Mié 9 dic' }))
    expect(await screen.findByRole('heading', { name: 'Ayer' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeInTheDocument()
    expect(busqueda(router)).toBe('')
    expect(screen.queryByRole('button', { name: 'Hoy' })).not.toBeInTheDocument()
  })

  it('las flechas pasan de mes: queda elegido el 1, u hoy al volver al mes actual', async () => {
    const fetchMock = simularAgenda()
    const { router } = renderizar('/panel/agenda?dia=2026-12-15')

    await screen.findByRole('heading', { name: 'Mar 15 dic' })
    expect(screen.getByText('Diciembre')).toHaveAttribute('aria-live', 'polite')

    await userEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    expect(screen.getByText('Enero 2027')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Vie 1 ene' })).toBeInTheDocument()
    expect(tira().getByRole('button', { name: 'Vie 1 ene' })).toHaveAttribute('aria-pressed', 'true')
    expect(busqueda(router)).toBe('?dia=2027-01-01')
    // Se sigue pidiendo solo la semana del día elegido.
    expect(pedidosAgenda(fetchMock).at(-1)).toMatch(/desde=2026-12-28&hasta=2027-01-03/)

    await userEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    expect(screen.getByText('Diciembre')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeInTheDocument()
    expect(busqueda(router)).toBe('')

    await userEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    expect(screen.getByText('Noviembre')).toBeInTheDocument()
    expect(tira().getAllByRole('button')).toHaveLength(30)
    expect(busqueda(router)).toBe('?dia=2026-11-01')

    // Desde otro mes, "Hoy" vuelve al actual.
    await userEvent.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(screen.getByText('Diciembre')).toBeInTheDocument()
    expect(busqueda(router)).toBe('')
  })

  it('las flechas del teclado mueven el foco entre los días del mes y Enter elige', async () => {
    const fetchMock = simularAgenda()
    const { router } = renderizar('/panel/agenda?dia=2026-12-30')
    await screen.findByRole('heading', { name: 'Mié 30 dic' })
    const dia = (name: string) => tira().getByRole('button', { name })

    // Con Tab se entra directo al elegido, y con otro Tab se sale de la tira.
    await userEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    await userEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    screen.getByRole('button', { name: 'Mes siguiente' }).focus()
    await userEvent.tab()
    expect(dia('Jue 10 dic')).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Día' })).toHaveFocus()
    await userEvent.tab({ shift: true })

    const pedidosAntes = pedidosAgenda(fetchMock).length
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowLeft}')
    expect(dia('Vie 11 dic')).toHaveFocus()
    // Mover el foco no elige ni pide nada.
    expect(busqueda(router)).toBe('')
    expect(pedidosAgenda(fetchMock)).toHaveLength(pedidosAntes)
    await userEvent.keyboard('{Enter}')
    expect(busqueda(router)).toBe('?dia=2026-12-11')
    expect(dia('Vie 11 dic')).toHaveFocus()

    // En las puntas no se pasa de mes.
    act(() => dia('Jue 31 dic').focus())
    await userEvent.keyboard('{ArrowRight}')
    expect(dia('Jue 31 dic')).toHaveFocus()
    act(() => dia('Mar 1 dic').focus())
    await userEvent.keyboard('{ArrowLeft}')
    expect(dia('Mar 1 dic')).toHaveFocus()
    expect(screen.getByText('Diciembre')).toBeInTheDocument()
  })

  it('la tira se acomoda sin animación al entrar y al cambiar de mes, y se desliza dentro del mes', async () => {
    const original = Element.prototype.scrollTo
    const scroll = vi.fn()
    Element.prototype.scrollTo = scroll as typeof original
    try {
      simularAgenda()
      renderizar()
      await screen.findByRole('heading', { name: 'Hoy' })
      const ultimo = () => (scroll.mock.lastCall as [ScrollToOptions])[0].behavior
      expect(scroll).toHaveBeenCalledTimes(1)
      expect(ultimo()).toBe('instant')

      // "auto" sigue el scroll-behavior del CSS: suave, salvo prefers-reduced-motion.
      await userEvent.click(tira().getByRole('button', { name: 'Lun 14 dic' }))
      expect(scroll).toHaveBeenCalledTimes(2)
      expect(ultimo()).toBe('auto')

      await userEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }))
      expect(scroll).toHaveBeenCalledTimes(3)
      expect(ultimo()).toBe('instant')
    } finally {
      Element.prototype.scrollTo = original
    }
  })

  it('en compu la tira es un calendario: el día 1 en su columna, sin celdas vacías', async () => {
    simularAgenda()
    renderizar()
    await screen.findByRole('heading', { name: 'Hoy' })

    // El 1 de diciembre de 2026 es martes: segunda columna.
    const grupo = screen.getByRole('group', { name: 'Días del mes' })
    expect(grupo).toHaveClass('lg:grid-cols-7')
    expect(tira().getByRole('button', { name: 'Mar 1 dic' })).toHaveClass('lg:col-start-2')
    expect(tira().getByRole('button', { name: 'Mié 2 dic' }).className).not.toContain('col-start')
    // Las flechas pasan de hermano en hermano: tiene que haber solo días.
    expect(grupo.children).toHaveLength(31)

    // El 1 de noviembre es domingo: la última.
    await userEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    expect(tira().getByRole('button', { name: 'Dom 1 nov' })).toHaveClass('lg:col-start-7')
  })

  it('en compu no desliza nada; al achicar la ventana, el día elegido queda centrado', async () => {
    const original = Element.prototype.scrollTo
    const scroll = vi.fn()
    Element.prototype.scrollTo = scroll as typeof original
    const ventana = simularVentana(true)
    try {
      simularAgenda()
      renderizar()
      await screen.findByRole('heading', { name: 'Hoy' })
      await userEvent.click(tira().getByRole('button', { name: 'Lun 14 dic' }))
      await userEvent.keyboard('{ArrowRight}')
      expect(tira().getByRole('button', { name: 'Mar 15 dic' })).toHaveFocus()
      expect(scroll).not.toHaveBeenCalled()

      act(() => ventana.cambiar(false))
      expect(scroll).toHaveBeenCalledTimes(1)
      expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'instant' }))
    } finally {
      Element.prototype.scrollTo = original
    }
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

  it('con "Ver cancelados" y ninguno ese día, avisa arriba de la lista, que sigue igual', async () => {
    simularAgenda()
    renderizar('/panel/agenda?cancelados=1')

    const lista = await screen.findByRole('list', { name: 'Turnos del día' })
    const aviso = screen.getByText('No hubo turnos cancelados este día')
    expect(aviso.compareDocumentPosition(lista) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(within(lista).getAllByRole('button')).toHaveLength(3)
  })

  it.each([
    ['CLIENTE', 'Canceló el cliente'],
    ['BARBERO', 'Cancelaste vos'],
  ] as const)('un cancelado por %s dice "%s", y no cuenta en el resumen', async (canceladoPor, texto) => {
    simularAgenda({ turnos: [turnoJuan(), { ...turnoAna(), estado: 'CANCELADO', canceladoPor }] })
    renderizar('/panel/agenda?cancelados=1')

    const ana = await screen.findByRole('button', {
      name: `11:00, Ana Gómez, Barba, 45 min, ${texto}, Cancelado`,
    })
    expect(within(ana).getByText(texto)).toBeInTheDocument()
    expect(within(ana).getByText('Cancelado')).toBeInTheDocument()
    expect(screen.getByText(/^1 turno · \$\s8\.000$/)).toBeInTheDocument()
    expect(screen.queryByText(/No hubo turnos cancelados/)).not.toBeInTheDocument()
  })

  it('si el backend no dice quién canceló, no lo inventa', async () => {
    simularAgenda({ turnos: [{ ...turnoAna(), estado: 'CANCELADO', canceladoPor: null }] })
    renderizar('/panel/agenda?cancelados=1')

    await screen.findByRole('button', { name: '11:00, Ana Gómez, Barba, 45 min, Cancelado' })
    expect(screen.queryByText(/^Cancel(ó|aste)/)).not.toBeInTheDocument()
  })

  it.each(['/panel/agenda', '/panel/agenda?vista=semana'])(
    'con el switch apagado no avisa nada (%s)',
    async (ruta) => {
      simularAgenda()
      renderizar(ruta)
      await screen.findByRole('list', { name: /^(Turnos del día|Días de la semana)$/ })
      expect(screen.getByRole('switch', { name: 'Ver cancelados' })).not.toBeChecked()
      expect(screen.queryByText(/cancelados? (este|esta)|^\d+ cancelados?$/)).not.toBeInTheDocument()
    },
  )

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
    expect(screen.getByRole('heading', { name: '7 – 13 dic' })).toBeInTheDocument()
    // Adentro de cada día están además sus turnos (se ven en compu).
    const dias = within(screen.getByRole('list', { name: 'Días de la semana' })).getAllByRole('button', {
      name: /^(Lun|Mar|Mié|Jue|Vie|Sáb|Dom) \d/,
    })
    expect(dias).toHaveLength(7)
    expect(
      screen.getByRole('button', { name: /^Jue 10 dic \(hoy\): 3 turnos · \$\s21\.000, con bloqueos$/ }),
    ).toBeInTheDocument()
    expect(busqueda(router)).toBe('?vista=semana')

    await userEvent.click(screen.getByRole('button', { name: 'Lun 7 dic: Sin turnos' }))
    expect(await screen.findByRole('heading', { name: 'Lun 7 dic' })).toBeInTheDocument()
    expect(busqueda(router)).toBe('?dia=2026-12-07')
  })

  it('con "Ver cancelados" y ninguno en la semana, avisa', async () => {
    simularAgenda()
    renderizar('/panel/agenda?vista=semana&cancelados=1')
    expect(await screen.findByText('No hubo turnos cancelados esta semana')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Días de la semana' })).toBeInTheDocument()
  })

  it.each([
    [1, '1 cancelado'],
    [2, '2 cancelados'],
  ])('con %i en un día, la semana dice "%s" sin sumarlos al resumen', async (cantidad, texto) => {
    const cancelados = Array.from({ length: cantidad }, (_, i) => ({
      ...turnoAna(),
      id: 20 + i,
      estado: 'CANCELADO' as const,
      canceladoPor: 'CLIENTE' as const,
    }))
    simularAgenda({ turnos: [turnoJuan(), ...cancelados], bloqueos: [] })
    renderizar('/panel/agenda?vista=semana&cancelados=1')

    const jueves = await screen.findByRole('button', { name: /^Jue 10 dic \(hoy\): 1 turno · \$\s8\.000, / })
    expect(jueves.getAttribute('aria-label')).toMatch(new RegExp(`, ${texto}$`))
    expect(within(jueves).getByText(texto)).toBeInTheDocument()
    expect(screen.queryByText(/No hubo turnos cancelados/)).not.toBeInTheDocument()
  })

  it('muestra la semana del día elegido en la tira, aunque cruce de mes', async () => {
    const fetchMock = simularAgenda()
    const { router } = renderizar('/panel/agenda?vista=semana')

    await screen.findByRole('list', { name: 'Días de la semana' })
    await userEvent.click(tira().getByRole('button', { name: 'Mié 30 dic' }))
    expect(screen.getByRole('heading', { name: '28 dic 2026 – 3 ene 2027' })).toBeInTheDocument()
    expect(busqueda(router)).toBe('?vista=semana&dia=2026-12-30')
    expect(pedidosAgenda(fetchMock).at(-1)).toMatch(/desde=2026-12-28&hasta=2027-01-03/)
    // La lista llega a enero; la tira sigue en diciembre.
    expect(await screen.findByRole('button', { name: 'Dom 3 ene: Sin turnos' })).toBeInTheDocument()
    expect(screen.getByText('Diciembre')).toBeInTheDocument()
    expect(tira().getAllByRole('button')).toHaveLength(31)
  })

  it('"Hoy" aparece solo si la semana no es la de hoy, y vuelve sin salir de la vista', async () => {
    simularAgenda()
    // Otro día, pero de esta semana.
    const { router } = renderizar('/panel/agenda?vista=semana&dia=2026-12-11')

    await screen.findByRole('list', { name: 'Días de la semana' })
    expect(screen.queryByRole('button', { name: 'Hoy' })).not.toBeInTheDocument()

    await userEvent.click(tira().getByRole('button', { name: 'Vie 4 dic' }))
    expect(screen.getByText('30 nov – 6 dic')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(screen.getByText('7 – 13 dic')).toBeInTheDocument()
    expect(busqueda(router)).toBe('?vista=semana')
    expect(screen.queryByRole('button', { name: 'Hoy' })).not.toBeInTheDocument()
  })
})

describe('AgendaPage: semana en compu', () => {
  /** La columna de un día. */
  const columna = async (dia: string) =>
    (await screen.findByRole('button', { name: new RegExp(`^${dia}.*:`) })).closest('li')!

  it('cada día tiene sus turnos y sus bloqueos, en orden de hora', async () => {
    simularAgenda({ bloqueos: [{ ...bloqueoTramite, inicio: '2026-12-10T09:00:00-03:00' }] })
    renderizar('/panel/agenda?vista=semana')

    await columna('Jue 10 dic')
    const jueves = within(await screen.findByRole('list', { name: 'Turnos del Jue 10 dic' }))
    expect(jueves.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '07:00Pedro RuizCorte',
      '08:00Juan PérezCorte',
      'Bloqueado09:00 a 16:00Trámite',
      '11:00Ana GómezBarba',
    ])
    // El mismo nombre que en la vista del día.
    expect(
      jueves.getByRole('button', { name: '11:00, Ana Gómez, Barba, 45 min, Próximo' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('list', { name: /^Turnos del/ })).toHaveLength(1)
    // Junto al rango, el total de la semana.
    expect(screen.getByText('3 turnos')).toBeInTheDocument()
  })

  it('"Cancelado" y "No vino" van escritos, no solo con el color; el cancelado, atenuado', async () => {
    simularAgenda({
      turnos: [
        turnoJuan(),
        { ...turnoAna(), estado: 'CANCELADO', canceladoPor: 'CLIENTE' },
        { ...turnoPedro(), estado: 'AUSENTE' },
      ],
    })
    renderizar('/panel/agenda?vista=semana&cancelados=1')

    const ana = await screen.findByRole('button', { name: /Ana Gómez.*Cancelado$/ })
    expect(within(ana).getByText('Cancelado')).toHaveClass('text-aviso')
    expect(ana).toHaveClass('opacity-80')
    const pedro = screen.getByRole('button', { name: /Pedro Ruiz.*No vino$/ })
    expect(within(pedro).getByText('No vino')).toHaveClass('text-aviso')
    expect(pedro).not.toHaveClass('opacity-80')
    const juan = screen.getByRole('button', { name: /Juan Pérez/ })
    expect(within(juan).queryByText('Completado')).not.toBeInTheDocument()
    expect(juan).not.toHaveClass('opacity-80')
  })

  it('un día bloqueado entero dice "Bloqueado", sin horas, y uno sin horario, "Cerrado"', async () => {
    simularAgenda({
      turnos: [],
      bloqueos: [
        { ...bloqueoTramite, inicio: '2026-12-10T00:00:00-03:00', fin: '2026-12-11T00:00:00-03:00' },
      ],
    })
    renderizar('/panel/agenda?vista=semana')

    // Solo atiende los jueves.
    expect(await screen.findAllByText('Cerrado')).toHaveLength(6)
    const jueves = within(await columna('Jue 10 dic'))
    expect(jueves.getByText('Bloqueado')).toBeInTheDocument()
    expect(jueves.queryByText('Cerrado')).not.toBeInTheDocument()
    expect(jueves.queryByText(/Todo el día/)).not.toBeInTheDocument()
  })

  it('un día sin horario pero con turnos no dice "Cerrado"', async () => {
    simularAgenda({ bloqueos: [], horarios: () => json(200, [{ ...franjasDePrueba[0], diaSemana: 1 }]) })
    renderizar('/panel/agenda?vista=semana')

    // Atiende los lunes: quedan martes, miércoles, viernes, sábado y domingo.
    expect(await screen.findAllByText('Cerrado')).toHaveLength(5)
    expect(within(await columna('Jue 10 dic')).queryByText('Cerrado')).not.toBeInTheDocument()
  })

  it('si fallan los horarios no inventa "Cerrado"', async () => {
    const fetchMock = simularAgenda({ horarios: () => problema(400) })
    renderizar('/panel/agenda?vista=semana')

    await screen.findByRole('list', { name: 'Días de la semana' })
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/api/v1/horarios'))).toBe(true)
    expect(screen.queryByText('Cerrado')).not.toBeInTheDocument()
  })

  it('tocar un turno abre el detalle, y al cerrarlo sigue en la semana', async () => {
    const fetchMock = simularAgenda()
    const { router } = renderizar('/panel/agenda?vista=semana&dia=2026-12-07')

    await userEvent.click(await screen.findByRole('button', { name: /^11:00, Ana Gómez/ }))
    const detalle = await screen.findByRole('dialog', { name: 'Turno' })
    expect(within(detalle).getByText('Ana Gómez')).toBeInTheDocument()
    expect(busqueda(router)).toBe('?vista=semana&dia=2026-12-07&turno=2')

    await userEvent.click(within(detalle).getByRole('button', { name: 'Cerrar' }))
    expect(busqueda(router)).toBe('?vista=semana&dia=2026-12-07')
    expect(screen.getByRole('list', { name: 'Días de la semana' })).toBeInTheDocument()
    expect(pedidosAgenda(fetchMock)).toHaveLength(1)
  })

  it('las flechas pasan de a una semana, también de un año a otro', async () => {
    const fetchMock = simularAgenda()
    const { router } = renderizar('/panel/agenda?vista=semana&dia=2026-12-24')

    await screen.findByRole('heading', { name: '21 – 27 dic' })
    await userEvent.click(screen.getByRole('button', { name: 'Semana siguiente' }))
    await userEvent.click(screen.getByRole('button', { name: 'Semana siguiente' }))
    expect(await screen.findByRole('heading', { name: /ene/ })).toBeInTheDocument()
    expect(busqueda(router)).toBe('?vista=semana&dia=2027-01-07')
    expect(pedidosAgenda(fetchMock).at(-1)).toMatch(/desde=2027-01-04&hasta=2027-01-10/)

    await userEvent.click(screen.getByRole('button', { name: 'Semana anterior' }))
    expect(screen.getByRole('heading', { name: '28 dic 2026 – 3 ene 2027' })).toBeInTheDocument()
    expect(busqueda(router)).toBe('?vista=semana&dia=2026-12-31')
  })

  it('las flechas de semana no están en la vista del día', async () => {
    simularAgenda()
    renderizar()
    await screen.findByRole('heading', { name: 'Hoy' })
    expect(screen.queryByRole('button', { name: /^Semana / })).not.toBeInTheDocument()
  })
})
