import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FranjaHoraria } from '../../api/types'
import { authDuenio, json, problema, renderConRutas, simularFetch } from '../../test/renderConRutas'
import { simularVentana } from '../../test/ventana'
import { HorariosPage } from './HorariosPage'

afterEach(() => vi.unstubAllGlobals())

const f = (diaSemana: number, horaInicio: string, horaFin: string): FranjaHoraria => ({
  diaSemana,
  horaInicio,
  horaFin,
})

/** Lunes partido, martes y sábado de corrido; el resto, cerrado. */
const SEMANA = [
  f(1, '10:00', '14:00'),
  f(1, '16:00', '20:00'),
  f(2, '09:00', '12:00'),
  f(6, '10:00', '20:00'),
]

async function renderizar({
  lista = SEMANA,
  put = (body: unknown) => json(200, body),
  compu = true,
}: { lista?: FranjaHoraria[]; put?: (body: unknown) => Response; compu?: boolean } = {}) {
  const ventana = simularVentana(compu)
  const fetchMock = simularFetch((url, metodo, body) => {
    if (!url.endsWith('/api/v1/horarios')) return json(404)
    return metodo === 'PUT' ? put(body) : json(200, lista)
  })
  renderConRutas(<HorariosPage />, { ruta: '/panel/horarios', auth: authDuenio() })
  await screen.findByRole('group', { name: 'Lunes' })
  const bodies = () =>
    fetchMock.mock.calls
      .filter(([, init]) => init?.method === 'PUT')
      .map(([, init]) => JSON.parse(init?.body as string) as unknown)
  return { ventana, bodies }
}

const dia = (nombre: string) => screen.getByRole('group', { name: nombre })
const boton = (nombre: string | RegExp) => screen.getByRole('button', { name: nombre })
const guardar = () => userEvent.click(boton('Guardar cambios'))
const pastillas = (nombre: string) =>
  within(dia(nombre))
    .queryAllByRole('button', { name: /^Editar franja/ })
    .map((b) => b.textContent)

/** Los type="time" no se tipean bien en jsdom. */
const cambiar = (campo: 'Desde' | 'Hasta', valor: string) =>
  fireEvent.change(screen.getByLabelText(campo), { target: { value: valor } })

describe('HorariosPage en compu', () => {
  it('una fila por día con sus franjas como pastillas y pintadas en la barra', async () => {
    await renderizar()

    expect(screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual([
      'Lunes',
      'Martes',
      'Miércoles',
      'Jueves',
      'Viernes',
      'Sábado',
      'Domingo',
    ])
    expect(pastillas('Lunes')).toEqual(['10:00 – 14:00', '16:00 – 20:00'])
    expect(dia('Lunes').querySelectorAll('[data-tramo]')).toHaveLength(2)
    expect(screen.queryByLabelText('Desde')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Bloquear días' })).toBeInTheDocument()
  })

  it('un día cerrado dice "Cerrado", sin pastillas ni tramos', async () => {
    await renderizar()

    expect(within(dia('Domingo')).getByText('Cerrado')).toBeInTheDocument()
    expect(pastillas('Domingo')).toEqual([])
    expect(dia('Domingo').querySelector('[data-tramo]')).toBeNull()
    expect(within(dia('Domingo')).queryByRole('button')).not.toBeInTheDocument()
  })

  it('muestra el resumen y lo actualiza al editar', async () => {
    await renderizar()
    const resumen = () => screen.getAllByRole('definition').map((dd) => dd.textContent)
    expect(resumen()).toEqual(['3', '21 h', '09:00 a 20:00'])

    await userEvent.click(screen.getByRole('switch', { name: 'Abrir sábado' }))
    expect(resumen()).toEqual(['2', '11 h', '09:00 a 20:00'])
  })

  it('guarda la semana entera en un PUT, como en el celular', async () => {
    const { bodies } = await renderizar()

    await userEvent.click(boton(/^Editar franja 1 del martes/))
    cambiar('Hasta', '13:00')
    await userEvent.click(boton('Listo'))
    expect(pastillas('Martes')).toEqual(['09:00 – 13:00'])
    await userEvent.click(boton('Agregar franja al martes'))
    cambiar('Desde', '15:00')
    cambiar('Hasta', '19:00')
    await userEvent.click(boton('Quitar franja 2 del lunes'))
    await userEvent.click(screen.getByRole('switch', { name: 'Abrir domingo' }))
    await userEvent.click(screen.getByRole('switch', { name: 'Abrir sábado' }))
    await guardar()

    expect(await screen.findByText('Guardamos tus horarios')).toBeInTheDocument()
    expect(bodies()).toEqual([
      [f(1, '10:00', '14:00'), f(2, '09:00', '13:00'), f(2, '15:00', '19:00'), f(0, '10:00', '20:00')],
    ])
  })

  it('sin cambios manda lo mismo que se cargó', async () => {
    const { bodies } = await renderizar()
    await guardar()
    await screen.findByText('Guardamos tus horarios')
    expect(bodies()).toEqual([SEMANA])
  })

  it('quitar la única franja cierra el día; con 4 no se puede agregar otra', async () => {
    const cuatro = ['08', '10', '12', '14'].map((h) => f(1, `${h}:00`, `${h}:30`))
    await renderizar({ lista: [...cuatro, f(2, '09:00', '12:00')] })

    expect(screen.queryByRole('button', { name: 'Agregar franja al lunes' })).not.toBeInTheDocument()
    await userEvent.click(boton('Quitar franja 1 del martes'))
    expect(within(dia('Martes')).getByText('Cerrado')).toBeInTheDocument()
  })

  it('valida igual: superpuestas, fin antes del inicio y horas vacías', async () => {
    const { bodies } = await renderizar()
    await userEvent.click(boton(/^Editar franja 2 del lunes/))
    cambiar('Desde', '13:00')
    await userEvent.click(boton('Listo'))
    await userEvent.click(boton(/^Editar franja 1 del martes/))
    cambiar('Hasta', '08:00')
    await userEvent.click(boton('Agregar franja al sábado'))
    await guardar()

    expect(
      await within(dia('Lunes')).findByText('El lunes, 13:00–20:00 se superpone con 10:00–14:00'),
    ).toBeInTheDocument()
    expect(boton(/^Editar franja 2 del lunes/)).toHaveAccessibleDescription(/se superpone/)
    expect(within(dia('Martes')).getByText(/la hora de fin tiene que ser posterior/)).toBeInTheDocument()
    expect(within(dia('Sábado')).getByText('Ingresá la hora de inicio')).toBeInTheDocument()
    expect(within(dia('Sábado')).getByText('Ingresá la hora de fin')).toBeInTheDocument()
    expect(bodies()).toEqual([])
  })

  it('el 400 del back va a la fila que corresponde; otro error, arriba', async () => {
    let respuesta = problema(400, {
      detail: 'Revisá los datos ingresados',
      errores: { '[2]': 'El martes: algo del backend' },
    })
    await renderizar({ put: () => respuesta })
    await guardar()
    expect(await within(dia('Martes')).findByText('El martes: algo del backend')).toBeInTheDocument()

    respuesta = problema(500, { detail: 'Se cayó el servidor' })
    await guardar()
    expect(await screen.findByRole('alert')).toHaveTextContent('Se cayó el servidor')
  })

  it('achicar la ventana no pierde lo editado', async () => {
    const { ventana } = await renderizar()
    await userEvent.click(boton('Quitar franja 2 del lunes'))
    act(() => ventana.cambiar(false))

    expect(within(dia('Lunes')).getAllByLabelText('Desde')).toHaveLength(1)
    expect(boton('Guardar horarios')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Copiar lunes/ })).not.toBeInTheDocument()
  })
})

describe('Copiar lunes', () => {
  const copiar = () => userEvent.click(boton('Copiar lunes a toda la semana'))

  it('pide confirmar, cambia solo los días abiertos y se guarda con "Guardar cambios"', async () => {
    const { bodies } = await renderizar()
    await copiar()
    expect(pastillas('Martes')).toEqual(['09:00 – 12:00'])
    await userEvent.click(boton('Sí, copiar'))

    expect(pastillas('Martes')).toEqual(['10:00 – 14:00', '16:00 – 20:00'])
    expect(pastillas('Sábado')).toEqual(['10:00 – 14:00', '16:00 – 20:00'])
    expect(within(dia('Domingo')).getByText('Cerrado')).toBeInTheDocument()
    expect(bodies()).toEqual([])

    // Cada día tiene su copia: editar uno no toca los demás.
    await userEvent.click(boton('Quitar franja 1 del martes'))
    expect(pastillas('Lunes')).toHaveLength(2)
    await guardar()
    await waitFor(() =>
      expect(bodies()).toEqual([
        [
          f(1, '10:00', '14:00'),
          f(1, '16:00', '20:00'),
          f(2, '16:00', '20:00'),
          f(6, '10:00', '14:00'),
          f(6, '16:00', '20:00'),
        ],
      ]),
    )
  })

  it('cancelar no cambia nada', async () => {
    await renderizar()
    await copiar()
    await userEvent.click(boton('Cancelar'))
    expect(pastillas('Martes')).toEqual(['09:00 – 12:00'])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('con el lunes cerrado está deshabilitado', async () => {
    await renderizar({ lista: [f(2, '09:00', '12:00')] })
    expect(boton('Copiar lunes a toda la semana')).toBeDisabled()
  })
})
