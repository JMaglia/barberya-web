import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, json, problema, renderConRutas } from '../../test/renderConRutas'
import {
  AHORA,
  HOY,
  pedidos,
  simularEstadisticas,
  suscripcionDePrueba,
  turnoEl,
} from './estadisticasDePrueba'
import { PanelInicioPage } from './PanelInicioPage'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AHORA)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const renderizar = () => renderConRutas(<PanelInicioPage />, { ruta: '/panel', auth: authDuenio() })

describe('PanelInicioPage', () => {
  it('muestra hoy con la fecha larga y los datos del día, que llevan a Estadísticas y a la agenda', async () => {
    simularEstadisticas()
    renderizar()

    const ingresos = await screen.findByRole('link', { name: /^Ingresos del día\s*\$\s24\.000$/ })
    expect(ingresos).toHaveAttribute('href', '/panel/estadisticas')
    expect(screen.getByRole('heading', { name: 'Hoy' })).toBeInTheDocument()
    expect(screen.getByText('Jueves 10 de diciembre')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Cortes realizados\s*2$/ })).toHaveAttribute(
      'href',
      '/panel/agenda',
    )
    expect(screen.getByRole('link', { name: /^Turnos pendientes\s*4$/ })).toHaveAttribute(
      'href',
      '/panel/agenda',
    )
  })

  it('lista los turnos que quedan hoy en orden, con "En curso" y "Próximo", y cada uno abre su detalle', async () => {
    const fetchMock = simularEstadisticas()
    renderizar()

    const lista = await screen.findByRole('list', { name: 'Próximos turnos' })
    const filas = within(lista).getAllByRole('link')
    // Ni el completado (Pedro) ni el que ya terminó sin marcarse (Juan).
    expect(filas.map((fila) => fila.getAttribute('aria-label'))).toEqual([
      '08:45, Lucía Fernández, Corte, En curso',
      '11:00, Ana Gómez, Barba, Próximo',
      '12:00, Marta Díaz, Corte, Próximo',
    ])
    expect(filas.map((fila) => fila.getAttribute('href'))).toEqual([
      '/panel/agenda?turno=3',
      '/panel/agenda?turno=4',
      '/panel/agenda?turno=5',
    ])
    // "En curso" en dorado; "Próximo", en todos los demás y sin dorado.
    expect(within(filas[0]).getByText('En curso')).toHaveClass('bg-oro')
    expect(within(filas[1]).getByText('Próximo')).not.toHaveClass('bg-oro')
    expect(within(filas[2]).getByText('Próximo')).not.toHaveClass('bg-oro')
    // Avatar con las iniciales del cliente.
    expect(within(filas[0]).getByRole('img', { name: 'Lucía Fernández' })).toHaveTextContent('LF')
    // La semana de hoy, sin cancelados: la misma consulta que la agenda.
    expect(pedidos(fetchMock, '/api/v1/agenda')).toEqual([
      expect.stringMatching(/desde=2026-12-07&hasta=2026-12-13&incluirCancelados=false$/),
    ])
  })

  it('sin turnos hoy muestra el vacío y deja los botones para cargar uno', async () => {
    simularEstadisticas({ turnos: {} })
    renderizar()

    expect(await screen.findByRole('heading', { name: 'No tenés turnos hoy' })).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Próximos turnos' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Nuevo turno' })).toHaveAttribute('href', '/panel/agenda/nuevo')
  })

  it('si ya pasaron todos los turnos de hoy, avisa que no quedan', async () => {
    simularEstadisticas({
      turnos: { [HOY]: [turnoEl(1, HOY, '07:00', '07:30', { estado: 'COMPLETADO' })] },
    })
    renderizar()

    expect(await screen.findByRole('heading', { name: 'No te quedan turnos por hoy' })).toBeInTheDocument()
  })

  it('lleva a "Llegó sin turno", "Nuevo turno" y "Ver agenda"', async () => {
    simularEstadisticas()
    renderizar()

    expect(await screen.findByRole('link', { name: 'Llegó sin turno' })).toHaveAttribute(
      'href',
      '/panel/agenda/sin-turno',
    )
    expect(screen.getByRole('link', { name: 'Nuevo turno' })).toHaveAttribute('href', '/panel/agenda/nuevo')
    expect(screen.getByRole('link', { name: 'Ver agenda' })).toHaveAttribute('href', '/panel/agenda')
  })

  it('suma el link de reservas para compu, una sola vez', async () => {
    simularEstadisticas()
    renderizar()

    const copiar = await screen.findByRole('button', { name: 'Copiar' })
    expect(copiar.closest('.hidden')).toHaveClass('lg:block')
    expect(screen.getAllByText(/\/barberia-lucas$/)).toHaveLength(1)
  })

  it('si falla el resumen muestra el error y lo vuelve a pedir', async () => {
    let falla = true
    const fetchMock = simularEstadisticas({
      hoy: () =>
        falla
          ? problema(500)
          : json(200, {
              fecha: HOY,
              turnos: { total: 0, completados: 0, pendientes: 0 },
              facturado: 0,
              proximoTurno: null,
            }),
    })
    renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Detalle 500')
    falla = false
    await userEvent.click(screen.getByRole('button', { name: 'Probá de nuevo' }))
    expect(await screen.findByRole('link', { name: /^Ingresos del día\s*\$\s0$/ })).toBeInTheDocument()
    expect(pedidos(fetchMock, '/estadisticas/hoy')).toHaveLength(2)
  })

  it('con un 429 deshabilita el reintento mientras dura Retry-After', async () => {
    simularEstadisticas({
      hoy: () => problema(429, { codigo: 'DEMASIADOS_INTENTOS' }, { 'Retry-After': '30' }),
    })
    renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Detalle 429')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^Probá de nuevo en 0:\d\d$/ })).toBeDisabled(),
    )
  })

  describe('aviso de la prueba', () => {
    it('con pocos días de prueba avisa arriba de Inicio y lleva al plan', async () => {
      simularEstadisticas({ suscripcion: () => json(200, suscripcionDePrueba({ diasRestantes: 3 })) })
      renderizar()

      const aviso = (await screen.findByText('Te quedan 3 días de prueba')).closest('[role="status"]')
      expect(aviso).not.toBeNull()
      expect(within(aviso as HTMLElement).getByRole('link', { name: 'Ver plan' })).toHaveAttribute(
        'href',
        '/panel/plan',
      )
    })

    it('con 4 días de prueba todavía no avisa', async () => {
      simularEstadisticas({ suscripcion: () => json(200, suscripcionDePrueba({ diasRestantes: 4 })) })
      renderizar()

      await screen.findByRole('link', { name: /^Ingresos del día/ })
      await screen.findByRole('list', { name: 'Próximos turnos' })
      expect(screen.queryByText(/días de prueba/)).not.toBeInTheDocument()
    })

    it('si falla la consulta de la suscripción, Inicio se ve igual y sin aviso', async () => {
      simularEstadisticas({ suscripcion: () => problema(500) })
      renderizar()

      await screen.findByRole('link', { name: /^Ingresos del día/ })
      await screen.findByRole('list', { name: 'Próximos turnos' })
      expect(screen.queryByText(/prueba/)).not.toBeInTheDocument()
      expect(screen.queryByRole('link', { name: 'Ver plan' })).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })
})
