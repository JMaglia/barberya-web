import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FranjaHoraria } from '../../api/types'
import { authDuenio, json, problema, renderConRutas, simularFetch } from '../../test/renderConRutas'
import { HorariosPage } from './HorariosPage'

afterEach(() => vi.unstubAllGlobals())

const f = (diaSemana: number, horaInicio: string, horaFin: string): FranjaHoraria => ({
  diaSemana,
  horaInicio,
  horaFin,
})

/** Lunes a sábado de 10 a 20; domingo cerrado. */
const SEMANA = [1, 2, 3, 4, 5, 6].map((d) => f(d, '10:00', '20:00'))

function simularBackend({
  lista = SEMANA,
  put = (body: unknown) => json(200, body),
}: {
  lista?: FranjaHoraria[]
  put?: (body: unknown) => Response
} = {}) {
  return simularFetch((url, metodo, body) => {
    if (!url.endsWith('/api/v1/horarios')) return json(404)
    return metodo === 'PUT' ? put(body) : json(200, lista)
  })
}

type FetchMock = ReturnType<typeof simularFetch>

function bodiesPut(fetchMock: FetchMock) {
  return fetchMock.mock.calls
    .filter(([, init]) => init?.method === 'PUT')
    .map(([, init]) => JSON.parse(init?.body as string) as unknown)
}

function renderizar() {
  return renderConRutas(<HorariosPage />, { ruta: '/panel/horarios', auth: authDuenio() })
}

const dia = (nombre: string) => screen.getByRole('group', { name: nombre })

/** Cambia la hora de una franja (los type="time" no se tipean bien en jsdom). */
function cambiarHora(nombreDia: string, campo: 'Desde' | 'Hasta', franja: number, valor: string) {
  fireEvent.change(within(dia(nombreDia)).getAllByLabelText(campo)[franja], { target: { value: valor } })
}

const guardar = () => userEvent.click(screen.getByRole('button', { name: 'Guardar horarios' }))

describe('HorariosPage', () => {
  it('carga la semana de lunes a domingo con sus franjas y los días cerrados', async () => {
    simularBackend()
    renderizar()

    const lunes = await screen.findByRole('group', { name: 'Lunes' })
    expect(screen.getByRole('heading', { name: 'Mis horarios' })).toBeInTheDocument()
    expect(screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual([
      'Lunes',
      'Martes',
      'Miércoles',
      'Jueves',
      'Viernes',
      'Sábado',
      'Domingo',
    ])
    expect(within(lunes).getByRole('switch', { name: 'Abrir lunes' })).toHaveAttribute('aria-checked', 'true')
    expect(within(lunes).getByLabelText('Desde')).toHaveValue('10:00')
    expect(within(lunes).getByLabelText('Hasta')).toHaveValue('20:00')
    expect(within(lunes).getByLabelText('Desde')).toHaveAttribute('step', '300')

    const domingo = dia('Domingo')
    expect(within(domingo).getByRole('switch', { name: 'Abrir domingo' })).toHaveAttribute('aria-checked', 'false')
    expect(within(domingo).getByText('Cerrado')).toBeInTheDocument()
    expect(within(domingo).queryByLabelText('Desde')).not.toBeInTheDocument()

    expect(screen.getByRole('link', { name: 'Bloquear días' })).toHaveAttribute(
      'href',
      '/panel/horarios/bloqueos',
    )
  })

  it('si falla la carga, muestra el error y deja reintentar', async () => {
    let intentos = 0
    simularFetch(() => {
      intentos += 1
      return intentos === 1 ? problema(500, { detail: 'Se cayó el servidor' }) : json(200, SEMANA)
    })
    renderizar()

    expect(await screen.findByText('Se cayó el servidor')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Probá de nuevo' }))
    expect(await screen.findByRole('group', { name: 'Lunes' })).toBeInTheDocument()
  })

  it('arma el PUT con la semana entera aplanada: turno partido, día abierto y día cerrado', async () => {
    const fetchMock = simularBackend()
    renderizar()
    await screen.findByRole('group', { name: 'Lunes' })

    // Lunes: turno partido.
    cambiarHora('Lunes', 'Hasta', 0, '13:00')
    await userEvent.click(within(dia('Lunes')).getByRole('button', { name: 'Agregar franja al lunes' }))
    cambiarHora('Lunes', 'Desde', 1, '14:00')
    cambiarHora('Lunes', 'Hasta', 1, '20:00')
    // Sábado: cerrado.
    await userEvent.click(screen.getByRole('switch', { name: 'Abrir sábado' }))
    expect(within(dia('Sábado')).getByText('Cerrado')).toBeInTheDocument()
    // Domingo: se abre con 10 a 20 y se cambia.
    await userEvent.click(screen.getByRole('switch', { name: 'Abrir domingo' }))
    cambiarHora('Domingo', 'Hasta', 0, '14:00')

    await guardar()

    expect(await screen.findByText('Guardamos tus horarios')).toBeInTheDocument()
    expect(bodiesPut(fetchMock)).toEqual([
      [
        f(1, '10:00', '13:00'),
        f(1, '14:00', '20:00'),
        f(2, '10:00', '20:00'),
        f(3, '10:00', '20:00'),
        f(4, '10:00', '20:00'),
        f(5, '10:00', '20:00'),
        f(0, '10:00', '14:00'),
      ],
    ])
  })

  it('quitar la única franja deja el día cerrado; todo cerrado manda la lista vacía', async () => {
    const fetchMock = simularBackend({ lista: [f(3, '10:00', '20:00')] })
    renderizar()
    await screen.findByRole('group', { name: 'Miércoles' })

    await userEvent.click(screen.getByRole('button', { name: 'Quitar franja 1 del miércoles' }))
    expect(screen.getByRole('switch', { name: 'Abrir miércoles' })).toHaveAttribute('aria-checked', 'false')

    await guardar()
    await screen.findByText('Guardamos tus horarios')
    expect(bodiesPut(fetchMock)).toEqual([[]])
  })

  it('no deja superponer franjas del mismo día (las que se tocan valen)', async () => {
    const fetchMock = simularBackend({ lista: [f(1, '09:00', '13:00')] })
    renderizar()
    await screen.findByRole('group', { name: 'Lunes' })

    await userEvent.click(screen.getByRole('button', { name: 'Agregar franja al lunes' }))
    cambiarHora('Lunes', 'Desde', 1, '12:00')
    cambiarHora('Lunes', 'Hasta', 1, '15:00')
    await guardar()

    expect(
      await within(dia('Lunes')).findByText('El lunes, 12:00–15:00 se superpone con 09:00–13:00'),
    ).toBeInTheDocument()
    expect(bodiesPut(fetchMock)).toEqual([])

    cambiarHora('Lunes', 'Desde', 1, '13:00')
    await guardar()
    await screen.findByText('Guardamos tus horarios')
    expect(bodiesPut(fetchMock)).toEqual([[f(1, '09:00', '13:00'), f(1, '13:00', '15:00')]])
  })

  it('pide que el fin sea posterior al inicio', async () => {
    const fetchMock = simularBackend()
    renderizar()
    await screen.findByRole('group', { name: 'Lunes' })

    cambiarHora('Martes', 'Desde', 0, '20:00')
    await guardar()

    expect(
      await within(dia('Martes')).findByText(
        'El martes, 20:00–20:00: la hora de fin tiene que ser posterior a la de inicio',
      ),
    ).toBeInTheDocument()
    expect(bodiesPut(fetchMock)).toEqual([])
  })

  it('pide minutos múltiplos de 5', async () => {
    const fetchMock = simularBackend()
    renderizar()
    await screen.findByRole('group', { name: 'Lunes' })

    cambiarHora('Miércoles', 'Desde', 0, '09:07')
    await guardar()

    expect(
      await within(dia('Miércoles')).findByText(
        'El miércoles, 09:07–20:00: las horas tienen que ser múltiplos de 5 minutos',
      ),
    ).toBeInTheDocument()
    expect(bodiesPut(fetchMock)).toEqual([])
  })

  it('muestra el 400 del backend en la franja que corresponde a cada índice', async () => {
    simularBackend({
      lista: [f(1, '09:00', '13:00'), f(1, '14:00', '20:00'), f(3, '10:00', '20:00')],
      put: () =>
        problema(400, {
          detail: 'Revisá los datos ingresados',
          errores: {
            '[2]': 'El miércoles, 10:00–20:00: algo del backend',
            '[1].horaFin': 'Ingresá la hora de fin',
          },
        }),
    })
    renderizar()
    await screen.findByRole('group', { name: 'Lunes' })

    await guardar()

    expect(
      await within(dia('Miércoles')).findByText('El miércoles, 10:00–20:00: algo del backend'),
    ).toBeInTheDocument()
    const hastaSegunda = within(dia('Lunes')).getAllByLabelText('Hasta')[1]
    expect(hastaSegunda).toHaveAttribute('aria-invalid', 'true')
    expect(within(dia('Lunes')).getByText('Ingresá la hora de fin')).toBeInTheDocument()
    expect(screen.queryByText('Revisá los datos ingresados')).not.toBeInTheDocument()
  })

  it('un error que no es de una franja se muestra arriba del botón', async () => {
    simularBackend({ put: () => problema(500, { detail: 'Se cayó el servidor' }) })
    renderizar()
    await screen.findByRole('group', { name: 'Lunes' })

    await guardar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Se cayó el servidor')
  })
})
