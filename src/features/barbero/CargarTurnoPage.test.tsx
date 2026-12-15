import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, json, problema, renderConRutas, rutaActual } from '../../test/renderConRutas'
import {
  AHORA,
  pedidosAgenda,
  pedidosBuscar,
  pedidosCargar,
  simularAgenda,
  turnoCargado,
} from './agendaDePrueba'
import { CargarTurnoPage } from './CargarTurnoPage'

// Solo se fija Date (jueves 10/12, 09:00 en Buenos Aires): los timers siguen siendo reales (debounce, toasts).
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AHORA)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function renderizar(ruta = '/panel/agenda/nuevo?dia=2026-12-10') {
  return renderConRutas(<CargarTurnoPage />, { ruta, path: '/panel/agenda/nuevo', auth: authDuenio() })
}

const siguiente = () => userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

async function elegirJuan() {
  await userEvent.type(await screen.findByLabelText('Buscar cliente'), 'juan')
  await userEvent.click(await screen.findByRole('button', { name: 'Juan Pérez, 11 5555-5555' }))
  await siguiente()
}

async function elegirCorte() {
  await userEvent.click(await screen.findByRole('radio', { name: /^Corte/ }))
  await siguiente()
}

async function elegirHora(hora = '09:00') {
  await userEvent.click(await screen.findByRole('button', { name: hora }))
  await siguiente()
}

const reservar = () => userEvent.click(screen.getByRole('button', { name: 'Reservar turno' }))

describe('CargarTurnoPage: cliente', () => {
  it('busca desde 2 caracteres y con debounce (un solo pedido), y deja cambiar el elegido', async () => {
    const fetchMock = simularAgenda()
    renderizar()

    const buscar = await screen.findByLabelText('Buscar cliente')
    await userEvent.type(buscar, 'j')
    expect(screen.getByText(/Escribí al menos 2/)).toBeInTheDocument()
    await userEvent.type(buscar, 'uan')

    expect(await screen.findByRole('button', { name: 'Juan Pérez, 11 5555-5555' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Juana Ruiz' })).toBeInTheDocument()
    expect(pedidosBuscar(fetchMock)).toEqual(['juan'])

    await userEvent.click(screen.getByRole('button', { name: 'Juana Ruiz' }))
    expect(screen.queryByLabelText('Buscar cliente')).not.toBeInTheDocument()
    expect(screen.getByText('Juana Ruiz')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Cambiar' }))
    expect(screen.getByLabelText('Buscar cliente')).toBeInTheDocument()
  })

  it('sin resultados ofrece cargarlo como nuevo', async () => {
    simularAgenda()
    renderizar()

    await userEvent.type(await screen.findByLabelText('Buscar cliente'), 'Zoe')
    await userEvent.click(await screen.findByRole('button', { name: 'Cargarlo como cliente nuevo' }))
    // Lo escrito en la búsqueda pasa al nombre.
    expect(screen.getByLabelText('Nombre y apellido')).toHaveValue('Zoe')
  })

  it('no avanza sin cliente', async () => {
    simularAgenda()
    renderizar()

    await screen.findByLabelText('Buscar cliente')
    await siguiente()
    expect(await screen.findByText('Elegí un cliente o cargá uno nuevo')).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: /^Corte/ })).not.toBeInTheDocument()
  })

  it('cliente nuevo: valida nombre y celular, y manda clienteNuevo sin clienteId', async () => {
    const fetchMock = simularAgenda()
    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo cliente' }))
    await siguiente()
    expect(await screen.findByText('Ingresá el nombre del cliente')).toBeInTheDocument()
    expect(screen.getByText('Ingresá el celular del cliente')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Nombre y apellido'), 'Pedro Gómez')
    await userEvent.type(screen.getByLabelText('Celular'), 'abc')
    await userEvent.type(screen.getByLabelText('Mail (opcional)'), 'pedro@')
    await siguiente()
    expect(await screen.findByText('El celular no es válido')).toBeInTheDocument()
    expect(screen.getByText('El mail no es válido')).toBeInTheDocument()

    await userEvent.clear(screen.getByLabelText('Celular'))
    await userEvent.type(screen.getByLabelText('Celular'), '11 4444-4444')
    await userEvent.clear(screen.getByLabelText('Mail (opcional)'))
    await siguiente()
    await elegirCorte()
    await elegirHora()
    expect(screen.getByLabelText('Resumen')).toHaveTextContent('Con Pedro Gómez · 30 min (cliente nuevo)')
    await reservar()

    await waitFor(() =>
      expect(pedidosCargar(fetchMock)).toEqual([
        {
          servicioId: 1,
          inicio: '2026-12-10T09:00:00-03:00',
          clienteNuevo: { nombre: 'Pedro Gómez', telefono: '11 4444-4444' },
        },
      ]),
    )
  })

  it('con ?cliente (desde la ficha) arranca con esa ficha elegida y vuelve a la ficha', async () => {
    const fetchMock = simularAgenda({
      ficha: (id) =>
        json(200, {
          id,
          nombre: 'Juan Pérez',
          telefono: '11 5555-5555',
          email: null,
          notas: null,
          activo: true,
          tieneCuenta: false,
          creadoEn: '2025-10-03T10:00:00-03:00',
          resumen: { turnosCompletados: 0, ausencias: 0, cancelados: 0, totalGastado: 0, ultimaVisita: null },
        }),
    })
    renderizar('/panel/agenda/nuevo?dia=2026-12-10&cliente=21')

    expect(await screen.findByRole('button', { name: 'Cambiar' })).toBeInTheDocument()
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument()
    expect(screen.queryByLabelText('Buscar cliente')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver' })).toHaveAttribute('href', '/panel/clientes/21')

    await siguiente()
    await elegirCorte()
    await elegirHora()
    await reservar()

    await waitFor(() =>
      expect(pedidosCargar(fetchMock)).toEqual([
        { servicioId: 1, inicio: '2026-12-10T09:00:00-03:00', clienteId: 21 },
      ]),
    )
  })

  it('si la ficha de ?cliente no carga, se elige el cliente como siempre', async () => {
    simularAgenda()
    renderizar('/panel/agenda/nuevo?dia=2026-12-10&cliente=99')

    expect(await screen.findByLabelText('Buscar cliente')).toBeInTheDocument()
  })
})

describe('CargarTurnoPage: servicio y horario', () => {
  it('solo muestra los servicios activos y no avanza sin elegir uno', async () => {
    simularAgenda()
    renderizar()

    await elegirJuan()
    expect(await screen.findByRole('radio', { name: /^Barba/ })).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: /^Color/ })).not.toBeInTheDocument()
    await siguiente()
    expect(await screen.findByText('Elegí un servicio')).toBeInTheDocument()
  })

  it('los chips son los huecos del día según la duración: no pisan turnos ni bloqueos ni lo que ya pasó', async () => {
    simularAgenda()
    renderizar()

    await elegirJuan()
    await elegirCorte()
    const chips = within(await screen.findByRole('group', { name: 'Horarios libres' }))
    const horarios = chips
      .getAllByRole('button')
      .map((chip) => chip.textContent)
      .filter((texto) => texto !== 'Otra hora')
    // 09:00 (ahora) a 11:00 (Ana), 11:45 a 15:00 (bloqueo) y 16:00 a 18:00; el Corte dura 30 min.
    expect(horarios.slice(0, 7)).toEqual(['09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30'])
    expect(horarios).not.toContain('08:30')
    expect(horarios).not.toContain('10:45')
    expect(horarios).toContain('11:45')
    expect(horarios).toContain('14:30')
    expect(horarios).not.toContain('14:45')
    expect(horarios).not.toContain('15:30')
    expect(horarios.at(-1)).toBe('17:30')
  })

  it('con ?hora (desde un hueco de la agenda) llega con ese horario elegido', async () => {
    const fetchMock = simularAgenda()
    renderizar('/panel/agenda/nuevo?dia=2026-12-10&hora=11:45')

    await elegirJuan()
    await elegirCorte()
    expect(await screen.findByRole('button', { name: '11:45' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Otra hora' })).toHaveAttribute('aria-pressed', 'false')
    await siguiente()
    await reservar()

    await waitFor(() =>
      expect(pedidosCargar(fetchMock)).toEqual([
        { servicioId: 1, inicio: '2026-12-10T11:45:00-03:00', clienteId: 21 },
      ]),
    )
  })

  it('si el servicio no entra en el hueco, la hora queda en "Otra hora" para corregirla', async () => {
    simularAgenda()
    renderizar('/panel/agenda/nuevo?dia=2026-12-10&hora=10:45')

    await elegirJuan()
    await elegirCorte()
    expect(await screen.findByLabelText('Hora')).toHaveValue('10:45')
  })

  it('ignora una ?hora inválida', async () => {
    simularAgenda()
    renderizar('/panel/agenda/nuevo?dia=2026-12-10&hora=25:99')

    await elegirJuan()
    await elegirCorte()
    await screen.findByRole('button', { name: '10:00' })
    await siguiente()
    expect(await screen.findByText('Elegí un horario')).toBeInTheDocument()
  })

  it('no avanza sin horario; al cambiar de día se borra la hora', async () => {
    simularAgenda()
    renderizar()

    await elegirJuan()
    await elegirCorte()
    await userEvent.click(await screen.findByRole('button', { name: '10:00' }))
    expect(screen.getByRole('button', { name: '10:00' })).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(screen.getByRole('button', { name: 'Mañana' }))
    await siguiente()
    expect(await screen.findByText('Elegí un horario')).toBeInTheDocument()
  })

  it('"Otra hora" deja cargar cualquier hora, con el offset de la barbería', async () => {
    const fetchMock = simularAgenda()
    renderizar()

    await elegirJuan()
    await elegirCorte()
    await userEvent.click(await screen.findByRole('button', { name: 'Otra hora' }))
    fireEvent.change(screen.getByLabelText('Hora'), { target: { value: '19:30' } })
    await siguiente()
    await userEvent.type(screen.getByLabelText('Notas (opcional)'), 'Viene con el hijo')
    await reservar()

    await waitFor(() =>
      expect(pedidosCargar(fetchMock)).toEqual([
        { servicioId: 1, inicio: '2026-12-10T19:30:00-03:00', clienteId: 21, notas: 'Viene con el hijo' },
      ]),
    )
  })
})

describe('CargarTurnoPage: al guardar', () => {
  it('vuelve a la agenda en el día del turno y avisa las advertencias', async () => {
    simularAgenda({ cargar: (body) => turnoCargado(body, ['FUERA_DE_HORARIO', 'PISA_BLOQUEO']) })
    renderizar('/panel/agenda/nuevo')

    await elegirJuan()
    await elegirCorte()
    // El viernes no atiende: no hay chips y va con "Otra hora".
    await userEvent.click(await screen.findByRole('button', { name: 'Mañana' }))
    expect(await screen.findByText(/No te quedan horarios libres este día/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Otra hora' }))
    fireEvent.change(screen.getByLabelText('Hora'), { target: { value: '10:00' } })
    await siguiente()
    expect(screen.getByLabelText('Resumen')).toHaveTextContent('Corte · Vie 11 dic, 10:00')
    await reservar()

    expect(await rutaActual()).toBe('/panel/agenda?dia=2026-12-11')
    expect(screen.getByText('Turno cargado')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Ojo: el turno quedó fuera de tu horario de atención y se pisa con un bloqueo de tu agenda.',
      ),
    ).toBeInTheDocument()
  })

  it('409 HORARIO_OCUPADO: vuelve al horario con el mensaje y relee la agenda', async () => {
    const fetchMock = simularAgenda({
      cargar: () =>
        problema(409, { codigo: 'HORARIO_OCUPADO', detail: 'Ese horario ya lo ocupa otro turno' }),
    })
    renderizar()

    await elegirJuan()
    await elegirCorte()
    await elegirHora()
    expect(pedidosAgenda(fetchMock)).toHaveLength(1)
    await reservar()

    expect(await screen.findByText('Ese horario ya lo ocupa otro turno')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Horarios libres' })).toBeInTheDocument()
    await waitFor(() => expect(pedidosAgenda(fetchMock)).toHaveLength(2))
  })

  it('errores.inicio queda en el horario', async () => {
    simularAgenda({
      cargar: () => problema(400, { errores: { inicio: 'Podés cargar turnos hasta un año adelante' } }),
    })
    renderizar()

    await elegirJuan()
    await elegirCorte()
    await elegirHora()
    await reservar()

    expect(await screen.findByText('Podés cargar turnos hasta un año adelante')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Horarios libres' })).toBeInTheDocument()
  })

  it('errores.cliente vuelve al paso del cliente', async () => {
    simularAgenda({
      cargar: () =>
        problema(400, {
          errores: { cliente: 'Elegí un cliente existente o cargá uno nuevo, no los dos' },
        }),
    })
    renderizar()

    await elegirJuan()
    await elegirCorte()
    await elegirHora()
    await reservar()

    expect(
      await screen.findByText('Elegí un cliente existente o cargá uno nuevo, no los dos'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cambiar' })).toBeInTheDocument()
  })

  it('otro error queda como aviso general', async () => {
    simularAgenda({ cargar: () => problema(404, { detail: 'No encontramos ese servicio' }) })
    renderizar()

    await elegirJuan()
    await elegirCorte()
    await elegirHora()
    await reservar()

    expect(await screen.findByRole('alert')).toHaveTextContent('No encontramos ese servicio')
  })
})
