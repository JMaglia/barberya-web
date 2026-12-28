import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MENSAJE_RESERVAS_SUSPENDIDAS } from '../../../api/errors'
import type {
  BarberiaPublicaResponse,
  DisponibilidadResponse,
  ServicioPublicoResponse,
  TurnoClienteResponse,
} from '../../../api/types'
import {
  authFalso,
  json,
  problema,
  renderConRutas,
  rutaActual,
  simularFetch,
  urlsPedidas,
  usuarioDePrueba,
} from '../../../test/renderConRutas'
import {
  MENSAJE_BARBERIA_PROPIA,
  MENSAJE_HORARIO_OCUPADO,
  MENSAJE_RESERVA_EN_CURSO,
  MENSAJE_TOPE_TURNOS,
} from './erroresReserva'
import { ReservarPage } from './ReservarPage'

// Jueves 10 de diciembre, 9:00 en Buenos Aires. Solo se fija Date: los timers siguen siendo reales.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-10T12:00:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const barberia: BarberiaPublicaResponse = {
  nombre: 'Barbería Lucas',
  slug: 'barberia-lucas',
  direccion: null,
  telefono: '11 5555 5555',
  zonaHoraria: 'America/Argentina/Buenos_Aires',
  cancelarHastaHoras: 24,
  reservaMaxDias: 30,
  reservaMinMinutos: 60,
}

const servicios: ServicioPublicoResponse[] = [
  { id: 3, nombre: 'Corte', descripcion: null, duracionMin: 30, precio: 8000 },
  { id: 4, nombre: 'Corte y barba', descripcion: 'Con toalla caliente', duracionMin: 45, precio: 12000 },
]

const VIERNES = ['2026-12-11T10:00:00-03:00', '2026-12-11T17:00:00-03:00', '2026-12-11T19:30:00-03:00']

/** Del jueves 10 al miércoles 23: el jueves sin lugar, el viernes con 3 horarios y el sábado con uno. */
function disponibilidad(viernes = VIERNES): DisponibilidadResponse {
  const dias = Array.from({ length: 14 }, (_, i) => {
    const fecha = `2026-12-${String(10 + i).padStart(2, '0')}`
    if (fecha === '2026-12-11') return { fecha, horarios: viernes }
    if (fecha === '2026-12-12') return { fecha, horarios: ['2026-12-12T11:00:00-03:00'] }
    return { fecha, horarios: [] }
  })
  return { zonaHoraria: barberia.zonaHoraria, duracionMin: 30, dias }
}

const turno: TurnoClienteResponse = {
  id: 55,
  inicio: '2026-12-11T17:00:00-03:00',
  fin: '2026-12-11T17:30:00-03:00',
  estado: 'CONFIRMADO',
  precio: 8000,
  servicio: { nombre: 'Corte', duracionMin: 30 },
  barberia: { nombre: 'Barbería Lucas', slug: 'barberia-lucas', direccion: null, telefono: null },
  cancelableHasta: '2026-12-10T17:00:00-03:00',
}

type Opciones = {
  disponibilidad?: () => Response
  reservar?: (body: unknown) => Response
}

function backend({ disponibilidad: disp = () => json(200, disponibilidad()), reservar }: Opciones = {}) {
  return simularFetch((url, metodo, body) => {
    if (url.endsWith('/public/barberias/barberia-lucas')) return json(200, barberia)
    if (url.endsWith('/public/barberias/barberia-lucas/servicios')) return json(200, servicios)
    if (url.includes('/disponibilidad?')) return disp()
    if (metodo === 'POST' && url.endsWith('/barberias/barberia-lucas/turnos') && reservar)
      return reservar(body)
    return problema(500)
  })
}

const clienteLogueado = () => authFalso({ usuario: usuarioDePrueba, autenticado: true, perfilCompleto: true })

function renderizar(ruta: string, auth = authFalso()) {
  return renderConRutas(<ReservarPage />, { ruta, path: '/:slug/reservar', auth })
}

const pedidosDeDisponibilidad = (fetchMock: ReturnType<typeof simularFetch>) =>
  urlsPedidas(fetchMock).filter((u) => u.includes('/disponibilidad?'))

describe('ReservarPage', () => {
  describe('paso 1: servicio', () => {
    it('lista los servicios y al elegir uno lo guarda en la query y pasa al paso 2', async () => {
      backend()
      const { router } = renderizar('/barberia-lucas/reservar')

      expect(await screen.findByRole('heading', { name: '¿Qué te hacés?' })).toBeInTheDocument()
      expect(screen.getByText('Paso 1 de 2')).toBeInTheDocument()
      expect(screen.getByText('Con toalla caliente')).toBeInTheDocument()

      await userEvent.click(screen.getByRole('radio', { name: /Corte y barba/ }))

      expect(await screen.findByRole('heading', { name: '¿Cuándo?' })).toBeInTheDocument()
      expect(new URLSearchParams(router.state.location.search).get('servicio')).toBe('4')
    })

    it('un servicio que no existe vuelve al paso 1', async () => {
      backend()
      renderizar('/barberia-lucas/reservar?servicio=999')
      expect(await screen.findByRole('heading', { name: '¿Qué te hacés?' })).toBeInTheDocument()
    })

    it('"Repetir turno" con un servicio que ya no está activo cae al paso 1 sin romper', async () => {
      // El back solo lista los activos: el 5 (dado de baja) no viene, aunque esté con día y hora en la URL.
      const fetchMock = backend()
      renderizar('/barberia-lucas/reservar?servicio=5&dia=2026-12-11&hora=17%3A00')

      expect(await screen.findByRole('heading', { name: '¿Qué te hacés?' })).toBeInTheDocument()
      expect(screen.getByRole('radio', { name: /Corte y barba/ })).toBeInTheDocument()
      expect(pedidosDeDisponibilidad(fetchMock)).toHaveLength(0)
    })

    it('404 del slug: "No encontramos esa barbería"', async () => {
      simularFetch(() => problema(404, { detail: 'No encontramos esa barbería' }))
      renderizar('/no-existe/reservar')
      expect(await screen.findByRole('heading', { name: 'No encontramos esa barbería' })).toBeInTheDocument()
    })
  })

  describe('paso 2: cuándo', () => {
    it('pide 14 días desde hoy (en la zona de la barbería) y elige el primero con lugar', async () => {
      const fetchMock = backend()
      const { router } = renderizar('/barberia-lucas/reservar?servicio=3')

      expect(await screen.findByText('Paso 2 de 2')).toBeInTheDocument()
      await waitFor(() =>
        expect(new URLSearchParams(router.state.location.search).get('dia')).toBe('2026-12-11'),
      )
      const url = new URL(pedidosDeDisponibilidad(fetchMock)[0], 'http://x')
      expect(Object.fromEntries(url.searchParams)).toEqual({
        servicioId: '3',
        desde: '2026-12-10',
        hasta: '2026-12-23',
      })

      const dias = screen.getByRole('group', { name: 'Días' })
      expect(within(dias).getByRole('button', { name: 'Jueves 10, sin horarios' })).toBeDisabled()
      expect(within(dias).getByRole('button', { name: 'Viernes 11' })).toHaveAttribute('aria-pressed', 'true')

      // Agrupados por momento del día.
      expect(within(screen.getByRole('region', { name: 'Mañana' })).getByText('10:00')).toBeInTheDocument()
      expect(within(screen.getByRole('region', { name: 'Tarde' })).getByText('17:00')).toBeInTheDocument()
      expect(within(screen.getByRole('region', { name: 'Noche' })).getByText('19:30')).toBeInTheDocument()

      expect(screen.getByRole('button', { name: 'Confirmar turno' })).toBeDisabled()
    })

    it('elegir un horario lo guarda en la query y lo muestra en el pie', async () => {
      backend()
      const { router } = renderizar('/barberia-lucas/reservar?servicio=3')

      await userEvent.click(await screen.findByRole('button', { name: '17:00' }))

      expect(new URLSearchParams(router.state.location.search).get('hora')).toBe('17:00')
      expect(screen.getByText('Viernes 11 · 17:00')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '17:00' })).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByRole('button', { name: 'Confirmar turno' })).toBeEnabled()
    })

    it('el resumen se monta una sola vez (pie en el celular, tarjeta en compu)', async () => {
      backend()
      renderizar('/barberia-lucas/reservar?servicio=3&dia=2026-12-11&hora=17:00')

      expect(await screen.findAllByText('Viernes 11 · 17:00')).toHaveLength(1)
      expect(screen.getAllByRole('button', { name: 'Confirmar turno' })).toHaveLength(1)
      for (const link of screen.getAllByRole('link', { name: 'Cambiar servicio' })) {
        expect(link).toHaveAttribute('href', '/barberia-lucas/reservar')
      }
    })

    it('la tira de días hace scroll hasta el día elegido (también el de la URL)', async () => {
      const scroll = vi.fn()
      Element.prototype.scrollIntoView = scroll
      backend()
      renderizar('/barberia-lucas/reservar?servicio=3&dia=2026-12-12')

      const sabado = await screen.findByRole('button', { name: 'Sábado 12' })
      await waitFor(() => expect(scroll).toHaveBeenCalled())
      expect(scroll.mock.contexts.at(-1)).toBe(sabado)
      expect(scroll).toHaveBeenLastCalledWith({ block: 'nearest', inline: 'center' })

      await userEvent.click(screen.getByRole('button', { name: 'Viernes 11' }))
      await waitFor(() =>
        expect(scroll.mock.contexts.at(-1)).toBe(screen.getByRole('button', { name: 'Viernes 11' })),
      )
    })

    it('cambiar de día borra la hora elegida', async () => {
      backend()
      const { router } = renderizar('/barberia-lucas/reservar?servicio=3&dia=2026-12-11&hora=17:00')

      await userEvent.click(await screen.findByRole('button', { name: 'Sábado 12' }))

      const query = new URLSearchParams(router.state.location.search)
      expect(query.get('dia')).toBe('2026-12-12')
      expect(query.get('hora')).toBeNull()
      expect(screen.getByRole('button', { name: '11:00' })).toBeInTheDocument()
    })

    it('sin horarios libres en todo el rango: EmptyState', async () => {
      backend({
        disponibilidad: () =>
          json(200, {
            ...disponibilidad([]),
            dias: disponibilidad([]).dias.map((d) => ({ ...d, horarios: [] })),
          }),
      })
      renderizar('/barberia-lucas/reservar?servicio=3')
      expect(await screen.findByText('No hay horarios libres en los próximos 14 días')).toBeInTheDocument()
    })

    it('402 RESERVAS_SUSPENDIDAS en la disponibilidad', async () => {
      backend({ disponibilidad: () => problema(402, { codigo: 'RESERVAS_SUSPENDIDAS' }) })
      renderizar('/barberia-lucas/reservar?servicio=3')
      expect(await screen.findByText(MENSAJE_RESERVAS_SUSPENDIDAS)).toBeInTheDocument()
    })

    it('una hora de la URL que ya no está libre se borra y se avisa', async () => {
      backend()
      const { router } = renderizar('/barberia-lucas/reservar?servicio=3&dia=2026-12-11&hora=15:00')

      expect(await screen.findByText(MENSAJE_HORARIO_OCUPADO)).toBeInTheDocument()
      expect(new URLSearchParams(router.state.location.search).get('hora')).toBeNull()
      expect(new URLSearchParams(router.state.location.search).get('dia')).toBe('2026-12-11')
    })
  })

  describe('confirmar', () => {
    const conTodo = '/barberia-lucas/reservar?servicio=3&dia=2026-12-11&hora=17%3A00'

    it('sin sesión manda a ingresar y vuelve al mismo punto con todo elegido', async () => {
      const fetchMock = backend()
      renderizar('/barberia-lucas/reservar?servicio=3')

      await userEvent.click(await screen.findByRole('button', { name: '17:00' }))
      await userEvent.click(screen.getByRole('button', { name: 'Confirmar turno' }))

      const destino = new URL((await rutaActual()) ?? '', 'http://x')
      expect(destino.pathname).toBe('/ingresar')
      expect(destino.searchParams.get('volver')).toBe(conTodo)
      expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
    })

    it('con perfil incompleto manda a completarlo', async () => {
      backend()
      renderizar(conTodo, authFalso({ usuario: usuarioDePrueba, autenticado: true, perfilCompleto: false }))

      await userEvent.click(await screen.findByRole('button', { name: 'Confirmar turno' }))

      const destino = new URL((await rutaActual()) ?? '', 'http://x')
      expect(destino.pathname).toBe('/completar-perfil')
      expect(destino.searchParams.get('volver')).toBe(conTodo)
    })

    it('con sesión reserva con el inicio tal cual vino y va al turno confirmado', async () => {
      const reservar = vi.fn(() => json(201, turno))
      backend({ reservar })
      renderizar(conTodo, clienteLogueado())

      await userEvent.click(await screen.findByRole('button', { name: 'Confirmar turno' }))

      expect(await rutaActual()).toBe('/barberia-lucas/turno/55')
      expect(reservar).toHaveBeenCalledWith({ servicioId: 3, inicio: '2026-12-11T17:00:00-03:00' })
    })

    it('409 HORARIO_NO_DISPONIBLE: vuelve a pedir los horarios, borra la hora y avisa', async () => {
      const fetchMock = backend({ reservar: () => problema(409, { codigo: 'HORARIO_NO_DISPONIBLE' }) })
      const { router } = renderizar(conTodo, clienteLogueado())

      await userEvent.click(await screen.findByRole('button', { name: 'Confirmar turno' }))

      expect(await screen.findByText(MENSAJE_HORARIO_OCUPADO)).toBeInTheDocument()
      expect(new URLSearchParams(router.state.location.search).get('hora')).toBeNull()
      await waitFor(() => expect(pedidosDeDisponibilidad(fetchMock)).toHaveLength(2))
    })

    it.each([
      ['TOPE_TURNOS', problema(409, { codigo: 'TOPE_TURNOS' }), MENSAJE_TOPE_TURNOS],
      [
        'barbería propia',
        problema(400, { title: 'Reserva no permitida', codigo: 'RESERVA_EN_BARBERIA_PROPIA' }),
        MENSAJE_BARBERIA_PROPIA,
      ],
      ['reserva en curso', problema(409, { title: 'Reserva en curso' }), MENSAJE_RESERVA_EN_CURSO],
      [
        'RESERVAS_SUSPENDIDAS',
        problema(402, { codigo: 'RESERVAS_SUSPENDIDAS' }),
        MENSAJE_RESERVAS_SUSPENDIDAS,
      ],
    ])('%s: muestra el aviso', async (_caso, respuesta, mensaje) => {
      backend({ reservar: () => respuesta.clone() })
      renderizar(conTodo, clienteLogueado())

      await userEvent.click(await screen.findByRole('button', { name: 'Confirmar turno' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(mensaje.replace(/\.$/, ''))
    })

    it('el aviso del tope lleva a mis turnos', async () => {
      backend({ reservar: () => problema(409, { codigo: 'TOPE_TURNOS' }) })
      renderizar(conTodo, clienteLogueado())

      await userEvent.click(await screen.findByRole('button', { name: 'Confirmar turno' }))

      expect(await screen.findByRole('link', { name: 'Ver mis turnos' })).toHaveAttribute(
        'href',
        '/mis-turnos',
      )
    })

    it('429: deshabilita el botón el tiempo de Retry-After', async () => {
      backend({ reservar: () => problema(429, { detail: 'Esperá un momento' }, { 'Retry-After': '30' }) })
      renderizar(conTodo, clienteLogueado())

      await userEvent.click(await screen.findByRole('button', { name: 'Confirmar turno' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Esperá un momento')
      expect(screen.getByRole('button', { name: /Probá de nuevo en 0:30/ })).toBeDisabled()
    })
  })
})

describe('con el navegador en otra zona', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('"hoy" para la disponibilidad es el de la barbería', async () => {
    vi.stubEnv('TZ', 'Asia/Tokyo')
    // Jueves 10 a las 23:30 en Buenos Aires = viernes 11 a las 11:30 en Tokio.
    vi.setSystemTime(new Date('2026-12-11T02:30:00Z'))
    const fetchMock = backend()
    renderizar('/barberia-lucas/reservar?servicio=3')

    await screen.findByText('Paso 2 de 2')
    await waitFor(() => expect(pedidosDeDisponibilidad(fetchMock)).toHaveLength(1))
    const url = new URL(pedidosDeDisponibilidad(fetchMock)[0], 'http://x')
    expect(url.searchParams.get('desde')).toBe('2026-12-10')
    // Y los horarios se muestran en hora de Buenos Aires.
    expect(await screen.findByRole('button', { name: '17:00' })).toBeInTheDocument()
  })
})
