import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BloqueoCreadoResponse, BloqueoResponse } from '../../api/types'
import {
  authDuenio,
  barberiaDePrueba,
  json,
  problema,
  renderConRutas,
  simularFetch,
} from '../../test/renderConRutas'
import { BloqueosPage } from './BloqueosPage'

// Solo se fija Date: los timers siguen siendo reales (toasts, user-event).
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-10T12:00:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** Del martes 15 al jueves 17 de diciembre, días completos en Buenos Aires. */
const vacaciones: BloqueoResponse = {
  id: 1,
  inicio: '2026-12-15T03:00:00Z',
  fin: '2026-12-18T03:00:00Z',
  motivo: 'Vacaciones',
}
/** Martes 22 de 14 a 18. */
const tramite: BloqueoResponse = {
  id: 2,
  inicio: '2026-12-22T17:00:00Z',
  fin: '2026-12-22T21:00:00Z',
  motivo: null,
}

type Responder = (body: unknown) => Response

function simularBackend({
  lista = [vacaciones, tramite],
  post = (body) => json(201, { id: 10, motivo: null, turnosAfectados: 0, ...(body as object) }),
  borrar = () => json(204),
}: { lista?: BloqueoResponse[]; post?: Responder; borrar?: Responder } = {}) {
  return simularFetch((url, metodo, body) => {
    if (url.endsWith('/api/v1/barberia')) return json(200, barberiaDePrueba)
    if (!url.includes('/api/v1/bloqueos')) return json(404)
    if (metodo === 'POST') return post(body)
    if (metodo === 'DELETE') return borrar(body)
    return json(200, lista)
  })
}

type FetchMock = ReturnType<typeof simularFetch>

function pedidos(fetchMock: FetchMock, metodo: string) {
  return fetchMock.mock.calls
    .filter(([, init]) => (init?.method ?? 'GET') === metodo)
    .map(([input, init]) => ({
      url: String(input),
      body: typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined,
    }))
}

function renderizar() {
  return renderConRutas(<BloqueosPage />, { ruta: '/panel/horarios/bloqueos', auth: authDuenio() })
}

async function abrirAlta() {
  await userEvent.click(await screen.findByRole('button', { name: 'Bloquear días' }))
  return screen.getByRole('dialog', { name: 'Nuevo bloqueo' })
}

/** Los campos de fecha no se tipean bien en jsdom: se cambian directo. */
function cambiar(dialogo: HTMLElement, etiqueta: string, valor: string) {
  fireEvent.change(within(dialogo).getByLabelText(etiqueta), { target: { value: valor } })
}

const enviar = (dialogo: HTMLElement) =>
  userEvent.click(within(dialogo).getByRole('button', { name: 'Bloquear' }))

describe('BloqueosPage: lista', () => {
  it('muestra los próximos en la zona de la barbería y los pide de ahora a 92 días', async () => {
    const fetchMock = simularBackend()
    renderizar()

    expect(await screen.findByText('Mar 15 dic al jue 17 dic')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bloqueos' })).toBeInTheDocument()
    expect(screen.getByText('Vacaciones')).toBeInTheDocument()
    expect(screen.getByText('Mar 22 dic, 14:00 a 18:00')).toBeInTheDocument()
    expect(screen.getByText(/Horario de Buenos Aires/)).toBeInTheDocument()
    expect(pedidos(fetchMock, 'GET').map((p) => p.url)).toContainEqual(
      expect.stringMatching(
        /\/api\/v1\/bloqueos\?desde=2026-12-10T12%3A00%3A00\.000Z&hasta=2027-03-12T12%3A00%3A00\.000Z$/,
      ),
    )
  })

  it('sin bloqueos muestra el estado vacío con el botón para crear', async () => {
    simularBackend({ lista: [] })
    renderizar()

    expect(await screen.findByRole('heading', { name: 'No tenés días bloqueados' })).toBeInTheDocument()
    expect(await abrirAlta()).toBeInTheDocument()
  })
})

describe('BloqueosPage: crear', () => {
  it('día completo: manda de las 00:00 del primero a las 00:00 del siguiente al último, en la zona', async () => {
    const fetchMock = simularBackend()
    renderizar()

    const dialogo = await abrirAlta()
    expect(within(dialogo).getByRole('switch', { name: 'Todo el día' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    cambiar(dialogo, 'Desde', '2026-12-24')
    cambiar(dialogo, 'Hasta (inclusive)', '2026-12-26')
    await userEvent.type(within(dialogo).getByLabelText('Motivo (opcional)'), 'Fiestas')
    await enviar(dialogo)

    expect(await screen.findByText('Bloqueamos esos días')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST')).toEqual([
      {
        url: expect.stringMatching(/\/api\/v1\/bloqueos$/) as string,
        body: { inicio: '2026-12-24T00:00:00-03:00', fin: '2026-12-27T00:00:00-03:00', motivo: 'Fiestas' },
      },
    ])
    expect(screen.queryByRole('dialog', { name: 'Nuevo bloqueo' })).not.toBeInTheDocument()
  })

  it('con horas: inicio y fin con fecha y hora', async () => {
    const fetchMock = simularBackend()
    renderizar()

    const dialogo = await abrirAlta()
    await userEvent.click(within(dialogo).getByRole('switch', { name: 'Todo el día' }))
    cambiar(dialogo, 'Inicio', '2026-12-23T14:00')
    cambiar(dialogo, 'Fin', '2026-12-23T16:30')
    await enviar(dialogo)

    await screen.findByText('Bloqueamos esos días')
    expect(pedidos(fetchMock, 'POST')[0].body).toEqual({
      inicio: '2026-12-23T14:00:00-03:00',
      fin: '2026-12-23T16:30:00-03:00',
    })
  })

  it('valida que el fin sea posterior al inicio sin llamar al backend', async () => {
    const fetchMock = simularBackend()
    renderizar()

    const dialogo = await abrirAlta()
    await userEvent.click(within(dialogo).getByRole('switch', { name: 'Todo el día' }))
    cambiar(dialogo, 'Inicio', '2026-12-23T16:00')
    cambiar(dialogo, 'Fin', '2026-12-23T14:00')
    await enviar(dialogo)

    expect(await within(dialogo).findByText('El fin tiene que ser posterior al inicio')).toBeInTheDocument()
    expect(within(dialogo).getByLabelText('Fin')).toHaveAttribute('aria-invalid', 'true')
    expect(pedidos(fetchMock, 'POST')).toEqual([])
  })

  it('marca en el campo los errores 400 del backend', async () => {
    simularBackend({
      post: () =>
        problema(400, {
          detail: 'Un bloqueo puede durar hasta 90 días',
          errores: { fin: 'Un bloqueo puede durar hasta 90 días' },
        }),
    })
    renderizar()

    const dialogo = await abrirAlta()
    cambiar(dialogo, 'Desde', '2026-12-24')
    cambiar(dialogo, 'Hasta (inclusive)', '2026-12-26')
    await enviar(dialogo)

    expect(await within(dialogo).findByText('Un bloqueo puede durar hasta 90 días')).toBeInTheDocument()
    expect(within(dialogo).getByLabelText('Hasta (inclusive)')).toHaveAttribute('aria-invalid', 'true')
  })

  it('si pisa turnos confirmados avisa, y "Deshacer" lo borra', async () => {
    const creado: BloqueoCreadoResponse = { ...vacaciones, id: 10, turnosAfectados: 3 }
    const fetchMock = simularBackend({ post: () => json(201, creado) })
    renderizar()

    const dialogo = await abrirAlta()
    cambiar(dialogo, 'Desde', '2026-12-15')
    cambiar(dialogo, 'Hasta (inclusive)', '2026-12-17')
    await enviar(dialogo)

    const aviso = await screen.findByRole('dialog', { name: 'Ojo con tus turnos' })
    expect(aviso).toHaveTextContent(
      'Este bloqueo se pisa con 3 turnos confirmados. No se cancelaron: avisales a tus clientes.',
    )
    await userEvent.click(within(aviso).getByRole('button', { name: 'Deshacer' }))

    expect(await screen.findByText('Deshicimos el bloqueo')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'DELETE').map((p) => p.url)).toEqual([
      expect.stringMatching(/\/api\/v1\/bloqueos\/10$/),
    ])
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Ojo con tus turnos' })).not.toBeInTheDocument(),
    )
  })

  it('con un solo turno lo dice en singular, y "Dejarlo" no borra nada', async () => {
    const fetchMock = simularBackend({ post: () => json(201, { ...vacaciones, id: 10, turnosAfectados: 1 }) })
    renderizar()

    const dialogo = await abrirAlta()
    cambiar(dialogo, 'Desde', '2026-12-15')
    cambiar(dialogo, 'Hasta (inclusive)', '2026-12-17')
    await enviar(dialogo)

    const aviso = await screen.findByRole('dialog', { name: 'Ojo con tus turnos' })
    expect(aviso).toHaveTextContent('Este bloqueo se pisa con 1 turno confirmado.')
    await userEvent.click(within(aviso).getByRole('button', { name: 'Dejarlo' }))

    expect(screen.queryByRole('dialog', { name: 'Ojo con tus turnos' })).not.toBeInTheDocument()
    expect(pedidos(fetchMock, 'DELETE')).toEqual([])
  })
})

describe('BloqueosPage: borrar', () => {
  it('pide confirmación y borra', async () => {
    const fetchMock = simularBackend()
    renderizar()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Borrar bloqueo: Mar 15 dic al jue 17 dic' }),
    )
    const confirmacion = screen.getByRole('dialog', { name: '¿Borrar este bloqueo?' })
    expect(confirmacion).toHaveTextContent('Mar 15 dic al jue 17 dic')
    expect(pedidos(fetchMock, 'DELETE')).toEqual([])

    await userEvent.click(within(confirmacion).getByRole('button', { name: 'Borrar' }))

    expect(await screen.findByText('Borramos el bloqueo')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'DELETE').map((p) => p.url)).toEqual([
      expect.stringMatching(/\/api\/v1\/bloqueos\/1$/),
    ])
  })

  it('"Cancelar" no borra; si el backend da 404 muestra su mensaje', async () => {
    const fetchMock = simularBackend({
      borrar: () => problema(404, { detail: 'No encontramos ese bloqueo' }),
    })
    renderizar()

    const botonBorrar = await screen.findByRole('button', {
      name: 'Borrar bloqueo: Mar 22 dic, 14:00 a 18:00',
    })
    await userEvent.click(botonBorrar)
    await userEvent.click(
      within(screen.getByRole('dialog', { name: '¿Borrar este bloqueo?' })).getByRole('button', {
        name: 'Cancelar',
      }),
    )
    expect(pedidos(fetchMock, 'DELETE')).toEqual([])

    await userEvent.click(botonBorrar)
    await userEvent.click(
      within(screen.getByRole('dialog', { name: '¿Borrar este bloqueo?' })).getByRole('button', {
        name: 'Borrar',
      }),
    )
    expect(await screen.findByText('No encontramos ese bloqueo')).toBeInTheDocument()
  })
})
