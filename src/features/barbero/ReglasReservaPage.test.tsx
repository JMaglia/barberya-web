import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BarberiaResponse } from '../../api/types'
import {
  authDuenio,
  barberiaDePrueba,
  json,
  problema,
  renderConRutas,
  rutaActual,
  simularFetch,
} from '../../test/renderConRutas'
import { ReglasReservaPage } from './ReglasReservaPage'

afterEach(() => vi.unstubAllGlobals())

function simularBackend(
  barberia: BarberiaResponse = barberiaDePrueba,
  patch: (body: unknown) => Response = (body) => json(200, { ...barberia, ...(body as object) }),
) {
  return simularFetch((url, metodo, body) => {
    if (!url.endsWith('/api/v1/barberia')) return json(404)
    return metodo === 'PATCH' ? patch(body) : json(200, barberia)
  })
}

function renderizar() {
  return renderConRutas(<ReglasReservaPage />, { ruta: '/panel/configuracion/reglas', auth: authDuenio() })
}

/** Grupo de chips de una regla, por su título. */
const grupo = (titulo: string) => screen.getByRole('group', { name: titulo })
const chip = (titulo: string, texto: string) => within(grupo(titulo)).getByRole('button', { name: texto })
const guardar = () => userEvent.click(screen.getByRole('button', { name: 'Guardar reglas' }))

describe('ReglasReservaPage', () => {
  it('marca los valores actuales de cada regla', async () => {
    simularBackend()
    renderizar()
    await screen.findByRole('group', { name: 'Cancelar hasta' })

    expect(chip('Cancelar hasta', '24 h')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Cancelar hasta', '2 h')).toHaveAttribute('aria-pressed', 'false')
    expect(chip('Reservar con hasta', '30 días')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Anticipación mínima', '1 h')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Pausa entre turnos', 'Sin pausa')).toHaveAttribute('aria-pressed', 'true')
  })

  it('un valor guardado que no está entre las opciones aparece como una más', async () => {
    simularBackend({ ...barberiaDePrueba, cancelarHastaHoras: 36, reservaMinMinutos: 90 })
    renderizar()
    await screen.findByRole('group', { name: 'Cancelar hasta' })

    const textos = within(grupo('Cancelar hasta'))
      .getAllByRole('button')
      .map((boton) => boton.textContent)
    expect(textos).toEqual(['Hasta el turno', '2 h', '12 h', '24 h', '36 h', '48 h'])
    expect(chip('Cancelar hasta', '36 h')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Anticipación mínima', '1 h 30 min')).toHaveAttribute('aria-pressed', 'true')
  })

  it('guarda las cuatro reglas y vuelve a Ajustes', async () => {
    const fetchMock = simularBackend()
    renderizar()
    await screen.findByRole('group', { name: 'Cancelar hasta' })

    await userEvent.click(chip('Cancelar hasta', '2 h'))
    await userEvent.click(chip('Reservar con hasta', '15 días'))
    await userEvent.click(chip('Anticipación mínima', 'Sin mínimo'))
    await userEvent.click(chip('Pausa entre turnos', '10 min'))
    expect(chip('Cancelar hasta', '2 h')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Cancelar hasta', '24 h')).toHaveAttribute('aria-pressed', 'false')
    await guardar()

    expect(await rutaActual()).toBe('/panel/configuracion')
    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')
    expect(JSON.parse(String(patch?.[1]?.body))).toEqual({
      cancelarHastaHoras: 2,
      reservaMaxDias: 15,
      reservaMinMinutos: 0,
      pausaEntreTurnosMin: 10,
    })
    expect(screen.getByText('Guardamos las reglas')).toBeInTheDocument()
  })

  it('400 con errores por campo: los muestra en su regla', async () => {
    simularBackend(barberiaDePrueba, () =>
      problema(400, {
        title: 'Datos inválidos',
        detail: 'Revisá los datos ingresados',
        errores: { reservaMaxDias: 'Los días de anticipación van de 1 a 365' },
      }),
    )
    renderizar()
    await screen.findByRole('group', { name: 'Cancelar hasta' })
    await guardar()

    expect(await screen.findByText('Los días de anticipación van de 1 a 365')).toBeInTheDocument()
    expect(grupo('Reservar con hasta')).toHaveAccessibleDescription('Los días de anticipación van de 1 a 365')
  })

  it('si falla la carga, muestra el error', async () => {
    simularFetch(() => problema(500, { detail: 'Se cayó el servidor' }))
    renderizar()
    expect(await screen.findByRole('alert')).toHaveTextContent('Se cayó el servidor')
    expect(screen.getByRole('button', { name: 'Probá de nuevo' })).toBeInTheDocument()
  })
})
