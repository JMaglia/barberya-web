import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MiTurnoResponse, PaginaResponse } from '../../api/types'
import {
  authFalso,
  json,
  problema,
  renderConRutas,
  rutaActual,
  simularFetch,
  urlsPedidas,
  usuarioDePrueba,
} from '../../test/renderConRutas'
import { EncabezadoCliente } from './EncabezadoCliente'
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
const renderizar = () =>
  renderConRutas(
    <>
      <EncabezadoCliente />
      <MisTurnosPage />
    </>,
    { ruta: '/mis-turnos', auth: cliente() },
  )

const pedidos = (fetchMock: ReturnType<typeof simularFetch>, alcance: string) =>
  urlsPedidas(fetchMock).filter((u) => u.includes(`alcance=${alcance}`))

const tarjeta = (nombre: RegExp) => screen.getByRole('group', { name: nombre })

describe('MisTurnosPage', () => {
  it('saluda, y el avatar lleva a Mi cuenta', async () => {
    backend()
    renderizar()
    expect(await screen.findByText('Hola, Lucas')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Tenés 3 turnos' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Mi cuenta' })).toHaveAttribute('href', '/mi-cuenta')
  })

  it('el próximo turno destacado con "Mañana", y el resto abajo', async () => {
    backend()
    renderizar()

    const destacado = await screen.findByRole('group', { name: 'Turno Viernes 11 · 17:00 en Barbería Lucas' })
    expect(screen.getByRole('heading', { name: 'Próximo turno' })).toBeInTheDocument()
    expect(within(destacado).getByText('Viernes 11 dic · 17:00')).toBeInTheDocument()
    expect(within(destacado).getByText('Podés cancelar hasta hoy a las 17:00.')).toBeInTheDocument()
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
    expect(lucasCard).toHaveTextContent('3 visitas · Corte')
    expect(within(lucasCard).getByRole('link', { name: 'Repetir turno' })).toHaveAttribute(
      'href',
      '/barberia-lucas/reservar?servicio=3',
    )

    const tanoCard = screen.getByRole('group', { name: 'El Tano' })
    expect(tanoCard).toHaveTextContent('1 visita · Barba')
    expect(within(tanoCard).getByRole('link', { name: 'Repetir turno' })).toHaveAttribute(
      'href',
      '/el-tano/reservar?servicio=9',
    )
  })

  it('historial: los últimos 3 con su estado, "Ver todo" y "Cargar más"', async () => {
    const fetchMock = backend()
    renderizar()

    const historial = await screen.findByRole('region', { name: 'Historial' })
    expect(within(historial).getAllByRole('listitem')).toHaveLength(3)
    expect(within(historial).getByText('Cancelado')).toBeInTheDocument()
    await userEvent.click(within(historial).getByRole('button', { name: 'Ver todo' }))
    expect(within(historial).getAllByRole('listitem')).toHaveLength(6)
    expect(within(historial).getByText('Ausente')).toBeInTheDocument()
    expect(
      within(historial).getByRole('link', { name: 'Repetir Corte y barba en Barbería Lucas' }),
    ).toHaveAttribute('href', '/barberia-lucas/reservar?servicio=4')

    await userEvent.click(within(historial).getByRole('button', { name: 'Cargar más' }))
    await waitFor(() => expect(within(historial).getAllByRole('listitem')).toHaveLength(7))
    expect(pedidos(fetchMock, 'pasados').some((u) => u.includes('page=1'))).toBe(true)
    expect(within(historial).queryByRole('button', { name: 'Cargar más' })).not.toBeInTheDocument()
  })

  it('un turno hoy que ya no se puede cancelar: dirección, cómo llegar y WhatsApp en vez de calendario', async () => {
    const barberia = { ...lucas, direccion: 'Av. Rivadavia 1234', telefono: '11 5555-5555' }
    backend({
      proximos: [
        turno(24, '2026-12-10T17:00:00-03:00', { barberia, cancelableHasta: '2026-12-09T17:00:00-03:00' }),
      ],
    })
    renderizar()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Te esperan hoy a las 17:00' }),
    ).toBeInTheDocument()
    const destacado = tarjeta(/Jueves 10/)
    expect(within(destacado).getByText('Av. Rivadavia 1234')).toBeInTheDocument()
    expect(within(destacado).getByRole('link', { name: 'Cómo llegar' })).toBeInTheDocument()
    expect(within(destacado).getByRole('link', { name: 'Escribirle' }).getAttribute('href')).toMatch(
      /^https:\/\/wa\.me\/5491155555555\?text=/,
    )
    expect(within(destacado).queryByRole('button')).not.toBeInTheDocument()
    expect(within(destacado).getByText(/Ya pasó el plazo/)).toBeInTheDocument()
  })

  it('primer turno, sin historial: avisa que después lo va a poder repetir', async () => {
    backend({ proximos: [proximo], pasados: [[]] })
    renderizar()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Te esperan mañana a las 17:00' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Es tu primera vez en Barbería Lucas')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Historial' })).not.toBeInTheDocument()
  })

  it('cuenta nueva: pide el link de la barbería y lleva a su página', async () => {
    backend({ proximos: [], pasados: [[]] })
    renderizar()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Reservá tu primer turno' }),
    ).toBeInTheDocument()
    const campo = screen.getByLabelText('¿Cuál es el link de tu barbería?')
    await userEvent.type(campo, 'https://instagram.com/lucas')
    await userEvent.click(screen.getByRole('button', { name: 'Ir a la barbería' }))
    expect(await screen.findByText(/Revisá el link/)).toBeInTheDocument()

    await userEvent.clear(campo)
    await userEvent.type(campo, 'https://barberya.com.ar/barberia-lucas')
    await userEvent.click(screen.getByRole('button', { name: 'Ir a la barbería' }))
    expect(await rutaActual()).toBe('/barberia-lucas')
  })

  it('sin próximos pero con historial: "Reservar de nuevo" en la última, y las otras abajo', async () => {
    backend({ proximos: [] })
    renderizar()
    expect(
      await screen.findByRole('heading', { level: 1, name: '¿Cuándo te cortás de nuevo?' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Último: sábado 5 dic · Corte')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Reservar de nuevo' })).toHaveAttribute(
      'href',
      '/barberia-lucas/reservar?servicio=3',
    )
    expect(screen.getByRole('heading', { name: 'Otras barberías' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Barbería Lucas' })).not.toBeInTheDocument()
    expect(tarjeta(/El Tano/)).toBeInTheDocument()
  })

  it('solo cancelados: no dice "de nuevo" ni inventa una última visita', async () => {
    backend({
      proximos: [],
      pasados: [[completado(15, '2026-11-28T10:00:00-03:00', { estado: 'CANCELADO' })]],
    })
    renderizar()
    expect(await screen.findByRole('heading', { level: 1, name: '¿Cuándo te cortás?' })).toBeInTheDocument()
    expect(screen.queryByText(/^Último/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Reservar turno' })).toBeInTheDocument()
  })
})
