import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MiTurnoResponse, PaginaResponse } from '../../api/types'
import {
  authFalso,
  json,
  problema,
  renderConRutas,
  simularFetch,
  urlsPedidas,
  usuarioDePrueba,
} from '../../test/renderConRutas'
import { MisTurnosPage } from './MisTurnosPage'

// Jueves 10 de diciembre, 9:00 en Buenos Aires. Solo se fija Date: los timers siguen siendo reales.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-10T12:00:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const lucas = { nombre: 'Barbería Lucas', slug: 'barberia-lucas', direccion: null, telefono: null }
const tano = { nombre: 'El Tano', slug: 'el-tano', direccion: null, telefono: null }
const corte = { nombre: 'Corte', duracionMin: 30 }

function turno(id: number, inicio: string, parcial: Partial<MiTurnoResponse> = {}): MiTurnoResponse {
  return {
    id,
    inicio,
    fin: inicio,
    estado: 'CONFIRMADO',
    precio: 8000,
    servicio: corte,
    barberia: lucas,
    cancelableHasta: '2026-12-31T00:00:00-03:00',
    servicioId: 3,
    puedeCancelar: true,
    ...parcial,
  }
}

/** Mañana a las 17, cancelable hasta hoy a las 17 (en plazo). */
const proximo = turno(21, '2026-12-11T17:00:00-03:00', { cancelableHasta: '2026-12-10T17:00:00-03:00' })
/** En plazo, pero el back dice que no se puede cancelar. */
const noCancelable = turno(22, '2026-12-15T10:00:00-03:00', { puedeCancelar: false, barberia: tano })
/** El back dijo que sí, pero el plazo ya venció (hoy a las 8). */
const vencido = turno(23, '2026-12-16T10:00:00-03:00', { cancelableHasta: '2026-12-10T08:00:00-03:00' })

const completado = (id: number, inicio: string, parcial: Partial<MiTurnoResponse> = {}) =>
  turno(id, inicio, { estado: 'COMPLETADO', puedeCancelar: false, ...parcial })

// Del más nuevo al más viejo, como los manda el backend.
const pasadosPagina0 = [
  completado(16, '2026-12-05T10:00:00-03:00'),
  completado(15, '2026-11-28T10:00:00-03:00', { estado: 'CANCELADO' }),
  completado(14, '2026-11-20T10:00:00-03:00', {
    barberia: tano,
    servicioId: 9,
    servicio: { nombre: 'Barba', duracionMin: 20 },
  }),
  completado(13, '2026-11-10T10:00:00-03:00', {
    servicioId: 4,
    servicio: { nombre: 'Corte y barba', duracionMin: 45 },
  }),
  completado(12, '2026-11-01T10:00:00-03:00', { estado: 'AUSENTE' }),
  completado(11, '2026-10-20T10:00:00-03:00'),
]
const pasadosPagina1 = [completado(10, '2026-10-01T10:00:00-03:00')]

const pagina = (contenido: MiTurnoResponse[], numero = 0, total = 1): PaginaResponse<MiTurnoResponse> => ({
  contenido,
  pagina: numero,
  tamanio: 50,
  totalElementos: contenido.length,
  totalPaginas: total,
})

type Backend = {
  proximos?: MiTurnoResponse[]
  pasados?: MiTurnoResponse[][]
  cancelar?: () => Response
}

function backend({
  proximos = [proximo, noCancelable, vencido],
  pasados = [pasadosPagina0, pasadosPagina1],
  cancelar,
}: Backend = {}) {
  return simularFetch((url, metodo) => {
    const u = new URL(url, 'http://x')
    if (u.pathname === '/api/v1/mis-turnos') {
      if (u.searchParams.get('alcance') === 'proximos') return json(200, pagina(proximos))
      const numero = Number(u.searchParams.get('page'))
      return json(200, pagina(pasados[numero] ?? [], numero, pasados.length))
    }
    if (metodo === 'POST' && u.pathname === '/api/v1/mis-turnos/21/cancelar' && cancelar) return cancelar()
    if (u.pathname.endsWith('/calendario.ics')) return new Response('BEGIN:VCALENDAR', { status: 200 })
    return problema(500)
  })
}

const cliente = () => authFalso({ usuario: usuarioDePrueba, autenticado: true, perfilCompleto: true })
const renderizar = () => renderConRutas(<MisTurnosPage />, { ruta: '/mis-turnos', auth: cliente() })

const pedidos = (fetchMock: ReturnType<typeof simularFetch>, alcance: string) =>
  urlsPedidas(fetchMock).filter((u) => u.includes(`alcance=${alcance}`))

const tarjeta = (nombre: RegExp) => screen.getByRole('group', { name: nombre })

describe('MisTurnosPage', () => {
  it('saluda, y el avatar lleva a Mi cuenta', async () => {
    backend()
    renderizar()
    expect(await screen.findByRole('heading', { name: 'Hola, Lucas' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Mi cuenta' })).toHaveAttribute('href', '/mi-cuenta')
  })

  it('el próximo turno destacado con "Mañana", y el resto abajo', async () => {
    backend()
    renderizar()

    const destacado = await screen.findByRole('group', { name: 'Turno Viernes 11 · 17:00 en Barbería Lucas' })
    expect(within(destacado).getByText('Próximo turno')).toBeInTheDocument()
    expect(within(destacado).getByText('Mañana')).toBeInTheDocument()
    expect(within(destacado).getByText(/\$\s*8\.000/)).toBeInTheDocument()
    expect(within(destacado).getByText('Corte · 30 min')).toBeInTheDocument()

    expect(screen.getByRole('heading', { name: 'También tenés' })).toBeInTheDocument()
    expect(tarjeta(/Martes 15 · 10:00 en El Tano/)).toBeInTheDocument()
    expect(tarjeta(/Miércoles 16 · 10:00/)).toBeInTheDocument()
  })

  it('"Cancelar" solo si el back dice que se puede y el plazo no venció', async () => {
    backend()
    renderizar()

    const destacado = await screen.findByRole('group', { name: /Viernes 11/ })
    expect(within(destacado).getByRole('button', { name: 'Cancelar' })).toBeInTheDocument()
    // puedeCancelar = false, aunque esté en plazo.
    expect(within(tarjeta(/Martes 15/)).queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument()
    // puedeCancelar = true, pero cancelableHasta ya pasó.
    expect(
      within(tarjeta(/Miércoles 16/)).queryByRole('button', { name: 'Cancelar' }),
    ).not.toBeInTheDocument()
  })

  it('cancelar en plazo: confirma en el modal, hace el POST y vuelve a pedir los turnos', async () => {
    const cancelar = vi.fn(() => json(200, { ...proximo, estado: 'CANCELADO' }))
    const fetchMock = backend({ cancelar })
    renderizar()

    const destacado = await screen.findByRole('group', { name: /Viernes 11/ })
    await userEvent.click(within(destacado).getByRole('button', { name: 'Cancelar' }))
    const modal = await screen.findByRole('dialog', { name: '¿Cancelar el turno?' })
    expect(modal).toHaveTextContent('Corte en Barbería Lucas, Viernes 11 de diciembre · 17:00')
    await userEvent.click(within(modal).getByRole('button', { name: 'Sí, cancelar' }))

    expect(await screen.findByText('Cancelaste el turno')).toBeInTheDocument()
    expect(cancelar).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(pedidos(fetchMock, 'proximos')).toHaveLength(2))
    expect(pedidos(fetchMock, 'pasados').length).toBeGreaterThanOrEqual(2)
  })

  it('cancelar fuera de plazo (409 del back): muestra el detail en el modal', async () => {
    backend({
      cancelar: () =>
        problema(409, { codigo: 'FUERA_DE_PLAZO', detail: 'Solo se puede cancelar hasta 24 horas antes' }),
    })
    renderizar()

    await userEvent.click(
      within(await screen.findByRole('group', { name: /Viernes 11/ })).getByRole('button', {
        name: 'Cancelar',
      }),
    )
    const modal = await screen.findByRole('dialog', { name: '¿Cancelar el turno?' })
    await userEvent.click(within(modal).getByRole('button', { name: 'Sí, cancelar' }))

    expect(await within(modal).findByRole('alert')).toHaveTextContent(
      'Solo se puede cancelar hasta 24 horas antes',
    )
  })

  it('"Agregar al calendario" baja el .ics del turno', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:turno-21')
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const fetchMock = backend()
    renderizar()

    const destacado = await screen.findByRole('group', { name: /Viernes 11/ })
    await userEvent.click(within(destacado).getByRole('button', { name: 'Agregar al calendario' }))

    await waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:turno-21'))
    expect(urlsPedidas(fetchMock)).toContain('/api/v1/mis-turnos/21/calendario.ics')
  })

  it('"Mis barberías" agrupa los completados con visitas, último servicio y "Repetir turno"', async () => {
    backend()
    renderizar()

    const lucasCard = await screen.findByRole('group', { name: 'Barbería Lucas' })
    expect(lucasCard).toHaveTextContent('3 visitas · Último: Corte')
    expect(within(lucasCard).getByRole('link', { name: 'Repetir turno' })).toHaveAttribute(
      'href',
      '/barberia-lucas/reservar?servicio=3',
    )

    const tanoCard = screen.getByRole('group', { name: 'El Tano' })
    expect(tanoCard).toHaveTextContent('1 visita · Último: Barba')
    expect(within(tanoCard).getByRole('link', { name: 'Repetir turno' })).toHaveAttribute(
      'href',
      '/el-tano/reservar?servicio=9',
    )
  })

  it('historial: los últimos 5 con su estado, "Ver todo" y "Cargar más"', async () => {
    const fetchMock = backend()
    renderizar()

    const historial = await screen.findByRole('region', { name: 'Historial' })
    expect(within(historial).getAllByRole('listitem')).toHaveLength(5)
    expect(within(historial).getByText('Cancelado')).toBeInTheDocument()
    expect(within(historial).getByText('Ausente')).toBeInTheDocument()
    expect(
      within(historial).getByRole('link', { name: 'Repetir Corte y barba en Barbería Lucas' }),
    ).toHaveAttribute('href', '/barberia-lucas/reservar?servicio=4')

    await userEvent.click(within(historial).getByRole('button', { name: 'Ver todo' }))
    expect(within(historial).getAllByRole('listitem')).toHaveLength(6)

    await userEvent.click(within(historial).getByRole('button', { name: 'Cargar más' }))
    await waitFor(() => expect(within(historial).getAllByRole('listitem')).toHaveLength(7))
    expect(pedidos(fetchMock, 'pasados').some((u) => u.includes('page=1'))).toBe(true)
    expect(within(historial).queryByRole('button', { name: 'Cargar más' })).not.toBeInTheDocument()
  })

  it('sin ningún turno: EmptyState que explica cómo reservar, sin "Sacar turno"', async () => {
    backend({ proximos: [], pasados: [[]] })
    renderizar()

    expect(await screen.findByRole('heading', { name: 'Todavía no tenés turnos' })).toBeInTheDocument()
    expect(screen.getByText(/entrá al link que te pasó tu barbería/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Sacar turno/ })).not.toBeInTheDocument()
  })

  it('sin próximos pero con historial: lo dice y muestra el resto', async () => {
    backend({ proximos: [] })
    renderizar()
    expect(await screen.findByText('No tenés turnos próximos')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Historial' })).toBeInTheDocument()
  })
})
