import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MiTurnoResponse, PaginaResponse, TurnoClienteResponse } from '../../../api/types'
import { limpiarDispositivo, simularDispositivo, UA } from '../../../test/dispositivo'
import {
  authFalso,
  json,
  problema,
  renderConRutas,
  rutaActual,
  simularFetch,
  usuarioDePrueba,
} from '../../../test/renderConRutas'
import { TurnoConfirmadoPage } from './TurnoConfirmadoPage'

// Jueves 10 de diciembre, 9:00 en Buenos Aires.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-10T12:00:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const turno: TurnoClienteResponse = {
  id: 55,
  inicio: '2026-12-17T17:00:00-03:00',
  fin: '2026-12-17T17:30:00-03:00',
  estado: 'CONFIRMADO',
  precio: 8000,
  servicio: { nombre: 'Corte', duracionMin: 30 },
  barberia: {
    nombre: 'Barbería Lucas',
    slug: 'barberia-lucas',
    direccion: 'Av. Corrientes 1234, CABA',
    telefono: null,
  },
  cancelableHasta: '2026-12-16T17:00:00-03:00',
}

const pagina = (contenido: MiTurnoResponse[]): PaginaResponse<MiTurnoResponse> => ({
  contenido,
  pagina: 0,
  tamanio: 50,
  totalElementos: contenido.length,
  totalPaginas: 1,
})

type Backend = { proximos?: MiTurnoResponse[]; ics?: () => Response; cancelar?: () => Response }

function backend({ proximos = [], ics, cancelar }: Backend = {}) {
  return simularFetch((url, metodo) => {
    if (url.includes('/mis-turnos?alcance=proximos')) return json(200, pagina(proximos))
    if (url.endsWith('/calendario.ics') && ics) return ics()
    if (metodo === 'POST' && url.endsWith('/mis-turnos/55/cancelar') && cancelar) return cancelar()
    // Datos públicos (para la zona): si fallan, se usa Buenos Aires.
    return problema(500)
  })
}

const cliente = () => authFalso({ usuario: usuarioDePrueba, autenticado: true, perfilCompleto: true })

function renderizar(state: unknown = { turno }) {
  return renderConRutas(<TurnoConfirmadoPage />, {
    ruta: '/barberia-lucas/turno/55',
    path: '/:slug/turno/:turnoId',
    state,
    auth: cliente(),
  })
}

describe('TurnoConfirmadoPage', () => {
  it('con el turno en el state lo muestra sin pedir la lista, y no habla de mails', async () => {
    const fetchMock = backend()
    renderizar()

    expect(
      await screen.findByRole('heading', { name: '¡Listo, tu turno está confirmado!' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Jueves 17 de diciembre · 17:00')).toBeInTheDocument()
    expect(screen.getByText('Corte · 30 min')).toBeInTheDocument()
    expect(screen.getByText(/Podés cancelar hasta el Miércoles 16 de diciembre · 17:00/)).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(/mail/i)
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('/mis-turnos?'))).toBe(false)

    expect(screen.getByRole('link', { name: 'Cómo llegar' })).toHaveAttribute(
      'href',
      expect.stringContaining('google.com/maps'),
    )
    expect(screen.getByRole('link', { name: 'Ver mis turnos' })).toHaveAttribute('href', '/mis-turnos')
    expect(screen.getByRole('link', { name: 'Volver a la barbería' })).toHaveAttribute(
      'href',
      '/barberia-lucas',
    )
  })

  it('sin dirección no muestra "Cómo llegar"', async () => {
    backend()
    renderizar({ turno: { ...turno, barberia: { ...turno.barberia, direccion: null } } })
    await screen.findByRole('heading', { name: '¡Listo, tu turno está confirmado!' })
    expect(screen.queryByRole('link', { name: 'Cómo llegar' })).not.toBeInTheDocument()
  })

  it('al recargar (sin state) lo busca entre los próximos', async () => {
    backend({ proximos: [{ ...turno, servicioId: 3, puedeCancelar: true }] })
    renderizar(null)
    expect(await screen.findByText('Jueves 17 de diciembre · 17:00')).toBeInTheDocument()
  })

  it('si no está entre los próximos: "No encontramos ese turno"', async () => {
    backend({ proximos: [] })
    renderizar(null)
    expect(await screen.findByRole('heading', { name: 'No encontramos ese turno' })).toBeInTheDocument()
  })

  it('fuera de plazo no ofrece cancelar', async () => {
    backend()
    renderizar({ turno: { ...turno, cancelableHasta: '2026-12-10T08:00:00-03:00' } })
    await screen.findByRole('heading', { name: '¡Listo, tu turno está confirmado!' })
    expect(screen.queryByRole('button', { name: 'Cancelar turno' })).not.toBeInTheDocument()
  })

  it('"Agregar al calendario" baja el .ics y revoca el object URL', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:turno-55')
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    backend({ ics: () => new Response('BEGIN:VCALENDAR', { status: 200 }) })
    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: 'Agregar al calendario' }))

    await waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:turno-55'))
    expect(click).toHaveBeenCalledTimes(1)
  })

  it('cancelar: confirma en el modal, hace el POST y vuelve a la barbería', async () => {
    const cancelar = vi.fn(() => json(200, { ...turno, estado: 'CANCELADO' }))
    backend({ cancelar })
    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar turno' }))
    const modal = await screen.findByRole('dialog', { name: '¿Cancelar el turno?' })
    await userEvent.click(within(modal).getByRole('button', { name: 'Sí, cancelar' }))

    expect(await rutaActual()).toBe('/barberia-lucas')
    expect(cancelar).toHaveBeenCalledTimes(1)
  })

  it('cancelar fuera de plazo muestra el detail', async () => {
    backend({
      cancelar: () =>
        problema(409, { codigo: 'FUERA_DE_PLAZO', detail: 'Solo se puede cancelar hasta 24 horas antes' }),
    })
    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar turno' }))
    const modal = await screen.findByRole('dialog', { name: '¿Cancelar el turno?' })
    await userEvent.click(within(modal).getByRole('button', { name: 'Sí, cancelar' }))

    expect(await screen.findByText('Solo se puede cancelar hasta 24 horas antes')).toBeInTheDocument()
  })
})

describe('TurnoConfirmadoPage: pop-up para agregar a inicio', () => {
  afterEach(limpiarDispositivo)

  const popup = () => screen.queryByRole('dialog', { name: 'Tené tus turnos a mano' })

  /** Llega como desde la reserva: navegando, con el turno en el state. */
  async function reservar() {
    const { router } = renderizar(null)
    await act(() => router.navigate('/barberia-lucas/reservar'))
    await act(() => router.navigate('/barberia-lucas/turno/55', { state: { turno }, replace: true }))
    await screen.findByRole('heading', { name: '¡Listo, tu turno está confirmado!' })
  }

  it('recién reservado aparece', async () => {
    simularDispositivo(UA.android)
    backend()
    await reservar()
    expect(popup()).toBeInTheDocument()
  })

  it('al recargar no aparece, aunque el navegador conserve el state', async () => {
    simularDispositivo(UA.android)
    backend()
    renderizar()
    await screen.findByRole('heading', { name: '¡Listo, tu turno está confirmado!' })
    expect(popup()).not.toBeInTheDocument()
  })

  it.each([
    ['en compu', UA.windows, {}],
    ['abierta desde el ícono', UA.android, { desdeIcono: true }],
  ])('%s no aparece', async (_nombre, ua, opciones) => {
    simularDispositivo(ua, opciones)
    backend()
    await reservar()
    expect(popup()).not.toBeInTheDocument()
  })
})
