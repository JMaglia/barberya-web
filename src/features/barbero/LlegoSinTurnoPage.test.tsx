import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, problema, renderConRutas, rutaActual } from '../../test/renderConRutas'
import { AHORA, pedidosCargar, simularAgenda } from './agendaDePrueba'
import { LlegoSinTurnoPage } from './LlegoSinTurnoPage'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AHORA)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function renderizar() {
  return renderConRutas(<LlegoSinTurnoPage />, {
    ruta: '/panel/agenda/sin-turno',
    path: '/panel/agenda/sin-turno',
    auth: authDuenio(),
  })
}

const siguiente = () => userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

/** Cliente y servicio: después va directo a notas y confirmar (sin día ni horario). */
async function completarPasos() {
  await userEvent.type(await screen.findByLabelText('Buscar cliente'), 'juan')
  await userEvent.click(await screen.findByRole('button', { name: 'Juan Pérez, 11 5555-5555' }))
  await siguiente()
  await userEvent.click(await screen.findByRole('radio', { name: /^Corte/ }))
  await siguiente()
}

describe('LlegoSinTurnoPage', () => {
  it('no pide horario: empieza ahora y vuelve a la agenda de hoy', async () => {
    const fetchMock = simularAgenda()
    renderizar()

    expect(await screen.findByRole('heading', { name: 'Llegó sin turno' })).toBeInTheDocument()
    expect(await screen.findByText('Paso 1 de 3')).toBeInTheDocument()
    await completarPasos()

    expect(screen.queryByRole('group', { name: 'Horarios libres' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Resumen')).toHaveTextContent('Corte · Se anota hoy, 09:00')
    await userEvent.click(screen.getByRole('button', { name: 'Registrar servicio' }))

    expect(await rutaActual()).toBe('/panel/agenda?dia=2026-12-10')
    expect(pedidosCargar(fetchMock)).toEqual([
      { servicioId: 1, inicio: '2026-12-10T09:00:00-03:00', clienteId: 21 },
    ])
    expect(screen.getByText('Servicio registrado')).toBeInTheDocument()
  })

  it('redondea la hora hacia abajo a 5 minutos', async () => {
    vi.setSystemTime(new Date('2026-12-10T12:07:40Z'))
    const fetchMock = simularAgenda()
    renderizar()

    await completarPasos()
    await userEvent.click(screen.getByRole('button', { name: 'Registrar servicio' }))

    await waitFor(() => expect(pedidosCargar(fetchMock)).toHaveLength(1))
    expect(pedidosCargar(fetchMock)[0].inicio).toBe('2026-12-10T09:05:00-03:00')
  })

  it('409 HORARIO_OCUPADO queda como aviso general', async () => {
    simularAgenda({
      cargar: () =>
        problema(409, { codigo: 'HORARIO_OCUPADO', detail: 'Ese horario ya lo ocupa otro turno' }),
    })
    renderizar()

    await completarPasos()
    await userEvent.click(screen.getByRole('button', { name: 'Registrar servicio' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Ese horario ya lo ocupa otro turno')
  })
})
