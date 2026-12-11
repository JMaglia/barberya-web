import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, json, problema, renderConRutas } from '../../test/renderConRutas'
import { AgendaPage } from './AgendaPage'
import { AHORA, pedidosAgenda, simularAgenda, turnoAna, turnoJuan, turnoPedro } from './agendaDePrueba'

// El detalle se prueba desde la agenda: se abre con ?turno= y las acciones releen la agenda.

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AHORA)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function renderizar(turnoId: number) {
  return renderConRutas(<AgendaPage />, {
    ruta: `/panel/agenda?turno=${turnoId}`,
    path: '/panel/agenda',
    auth: authDuenio(),
  })
}

const detalle = () => screen.findByRole('dialog', { name: 'Turno' })

type FetchMock = ReturnType<typeof simularAgenda>

const posts = (fetchMock: FetchMock) =>
  fetchMock.mock.calls
    .filter(([, init]) => init?.method === 'POST')
    .map(([input]) => String(input).replace(/^.*\/api\/v1/, ''))

describe('DetalleTurno: datos', () => {
  it('se abre al tocar un turno y muestra cliente, servicio, día, horario y precio', async () => {
    simularAgenda()
    const { router } = renderConRutas(<AgendaPage />, { ruta: '/panel/agenda', auth: authDuenio() })

    await userEvent.click(await screen.findByRole('button', { name: /Juan Pérez/ }))
    const dialogo = await detalle()
    expect(router.state.location.search).toBe('?turno=1')
    expect(within(dialogo).getByText('Juan Pérez')).toBeInTheDocument()
    expect(within(dialogo).getByText('11 5555-5555')).toBeInTheDocument()
    expect(within(dialogo).getByText('Corte · 30 min')).toBeInTheDocument()
    expect(within(dialogo).getByText('Jue 10 dic')).toBeInTheDocument()
    expect(within(dialogo).getByText('08:00 a 08:30')).toBeInTheDocument()
  })

  it('WhatsApp con el celular del cliente y un mensaje armado', async () => {
    simularAgenda()
    renderizar(1)

    const link = within(await detalle()).getByRole('link', { name: 'Escribirle por WhatsApp' })
    const mensaje = 'Hola Juan, te escribo de Barbería Lucas por tu turno del jue 10 dic a las 08:00.'
    expect(link).toHaveAttribute('href', `https://wa.me/5491155555555?text=${encodeURIComponent(mensaje)}`)
    expect(link).toHaveAttribute('target', '_blank')
  })

  it('sin celular no hay WhatsApp', async () => {
    simularAgenda()
    renderizar(2)

    const dialogo = await detalle()
    expect(within(dialogo).getByText('Sin celular')).toBeInTheDocument()
    expect(within(dialogo).queryByRole('link', { name: /WhatsApp/ })).not.toBeInTheDocument()
  })

  it('un turno que ya no está en la agenda saca el parámetro', async () => {
    simularAgenda()
    const { router } = renderizar(999)

    await screen.findByRole('button', { name: /Juan Pérez/ })
    await waitFor(() => expect(router.state.location.search).toBe(''))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('DetalleTurno: acciones según el estado', () => {
  it('confirmado que ya empezó: Completar y No vino, sin cancelar', async () => {
    simularAgenda()
    renderizar(1)

    const dialogo = await detalle()
    expect(within(dialogo).getByRole('button', { name: 'Completar' })).toBeInTheDocument()
    expect(within(dialogo).getByText(/Registra el cobro de \$\s8\.000/)).toBeInTheDocument()
    expect(within(dialogo).getByRole('button', { name: 'No vino' })).toBeInTheDocument()
    expect(within(dialogo).queryByRole('button', { name: 'Cancelar turno' })).not.toBeInTheDocument()
  })

  it('confirmado que no empezó: solo Cancelar turno', async () => {
    simularAgenda()
    renderizar(2)

    const dialogo = await detalle()
    expect(within(dialogo).getByRole('button', { name: 'Cancelar turno' })).toBeInTheDocument()
    expect(within(dialogo).queryByRole('button', { name: 'Completar' })).not.toBeInTheDocument()
    expect(within(dialogo).queryByRole('button', { name: 'No vino' })).not.toBeInTheDocument()
  })

  it('cancelado: sin acciones', async () => {
    simularAgenda({ turnos: [{ ...turnoAna(), estado: 'CANCELADO', canceladoPor: 'CLIENTE' }] })
    renderizar(2)

    const dialogo = await detalle()
    expect(within(dialogo).getByText('Lo canceló el cliente')).toBeInTheDocument()
    expect(
      within(dialogo).queryAllByRole('button', { name: /Completar|No vino|Cancelar turno|Volver/ }),
    ).toEqual([])
  })
})

describe('DetalleTurno: cambios', () => {
  it('Completar: manda el POST, relee la agenda y muestra el estado nuevo', async () => {
    const turnos = [turnoJuan()]
    const fetchMock = simularAgenda({
      turnos,
      accion: () => {
        turnos[0] = { ...turnos[0], estado: 'COMPLETADO' }
        return json(200, turnos[0])
      },
    })
    renderizar(1)

    await userEvent.click(within(await detalle()).getByRole('button', { name: 'Completar' }))
    expect(await screen.findByText('Turno completado: registramos el cobro')).toBeInTheDocument()
    expect(posts(fetchMock)).toEqual(['/turnos/1/completar'])
    expect(pedidosAgenda(fetchMock)).toHaveLength(2)
    const dialogo = await detalle()
    expect(within(dialogo).getByRole('button', { name: 'Volver a confirmado' })).toBeInTheDocument()
    expect(within(dialogo).getByText('Se borra el cobro de este turno.')).toBeInTheDocument()
  })

  it('No vino: marca AUSENTE', async () => {
    const fetchMock = simularAgenda()
    renderizar(1)

    await userEvent.click(within(await detalle()).getByRole('button', { name: 'No vino' }))
    expect(await screen.findByText('Lo marcamos como que no vino')).toBeInTheDocument()
    expect(posts(fetchMock)).toEqual(['/turnos/1/ausente'])
  })

  it('Volver a confirmado: revierte un completado', async () => {
    const fetchMock = simularAgenda()
    renderizar(3)

    await userEvent.click(within(await detalle()).getByRole('button', { name: 'Volver a confirmado' }))
    expect(await screen.findByText('El turno volvió a confirmado')).toBeInTheDocument()
    expect(posts(fetchMock)).toEqual(['/turnos/3/revertir'])
  })

  it('Cancelar pide confirmación; "Volver" no manda nada y confirmar cancela y cierra', async () => {
    const fetchMock = simularAgenda()
    const { router } = renderizar(2)

    const dialogo = await detalle()
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar turno' }))
    expect(within(dialogo).getByText(/No se puede deshacer/)).toBeInTheDocument()
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Volver' }))
    expect(posts(fetchMock)).toEqual([])

    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar turno' }))
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Sí, cancelar turno' }))
    expect(await screen.findByText('Cancelamos el turno')).toBeInTheDocument()
    expect(posts(fetchMock)).toEqual(['/turnos/2/cancelar'])
    await waitFor(() => expect(router.state.location.search).toBe(''))
  })
})

describe('DetalleTurno: errores por codigo', () => {
  async function fallar(turnoId: number, boton: string, respuesta: () => Response) {
    const fetchMock = simularAgenda({ accion: respuesta })
    const { router } = renderizar(turnoId)
    const dialogo = await detalle()
    await userEvent.click(within(dialogo).getByRole('button', { name: boton }))
    if (boton === 'Cancelar turno') {
      await userEvent.click(within(dialogo).getByRole('button', { name: 'Sí, cancelar turno' }))
    }
    return { fetchMock, router }
  }

  it('ESTADO_INVALIDO: muestra el detail, relee la agenda y cierra el detalle', async () => {
    const { fetchMock, router } = await fallar(1, 'Completar', () =>
      problema(409, { codigo: 'ESTADO_INVALIDO', detail: 'Este turno ya tiene un cobro' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('Este turno ya tiene un cobro')
    await waitFor(() => expect(router.state.location.search).toBe(''))
    expect(pedidosAgenda(fetchMock)).toHaveLength(2)
  })

  it('TODAVIA_NO_EMPEZO: muestra el detail y el detalle sigue abierto', async () => {
    const { router } = await fallar(1, 'No vino', () =>
      problema(409, { codigo: 'TODAVIA_NO_EMPEZO', detail: 'Este turno todavía no empezó' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('Este turno todavía no empezó')
    expect(router.state.location.search).toBe('?turno=1')
    expect(await detalle()).toBeInTheDocument()
  })

  it('NO_CANCELABLE: muestra el detail y cierra', async () => {
    const { router } = await fallar(2, 'Cancelar turno', () =>
      problema(409, {
        codigo: 'NO_CANCELABLE',
        detail: 'Este turno ya pasó: marcalo como completado o ausente desde la agenda',
      }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('Este turno ya pasó')
    await waitFor(() => expect(router.state.location.search).toBe(''))
  })

  it('HORARIO_OCUPADO al revertir un ausente: muestra el detail y sigue abierto', async () => {
    simularAgenda({
      turnos: [{ ...turnoPedro(), estado: 'AUSENTE' }],
      accion: () =>
        problema(409, { codigo: 'HORARIO_OCUPADO', detail: 'Ese horario ya lo ocupa otro turno' }),
    })
    const { router } = renderizar(3)

    const dialogo = await detalle()
    expect(within(dialogo).getByText('El turno vuelve a ocupar su horario.')).toBeInTheDocument()
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Volver a confirmado' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ese horario ya lo ocupa otro turno')
    expect(router.state.location.search).toBe('?turno=3')
  })

  it('404: el turno ya no existe, cierra', async () => {
    const { router } = await fallar(1, 'Completar', () =>
      problema(404, { detail: 'No encontramos ese turno' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('No encontramos ese turno')
    await waitFor(() => expect(router.state.location.search).toBe(''))
  })

  it('429: deshabilita las acciones mientras dura la espera', async () => {
    await fallar(1, 'Completar', () =>
      problema(429, { detail: 'Demasiados intentos' }, { 'Retry-After': '30' }),
    )
    const dialogo = await detalle()
    expect(await within(dialogo).findByText('Esperá 0:30 para probar de nuevo.')).toBeInTheDocument()
    expect(within(dialogo).getByRole('button', { name: 'Completar' })).toBeDisabled()
    expect(within(dialogo).getByRole('button', { name: 'No vino' })).toBeDisabled()
  })
})
