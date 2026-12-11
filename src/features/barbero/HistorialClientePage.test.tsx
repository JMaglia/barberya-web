import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { authDuenio, json, problema, renderConRutas } from '../../test/renderConRutas'
import { AHORA, historialDePrueba, pagina, pedidos, simularClientes } from './clientesDePrueba'
import { HistorialClientePage } from './HistorialClientePage'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AHORA)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function renderizar() {
  return renderConRutas(<HistorialClientePage />, {
    ruta: '/panel/clientes/5/historial',
    path: '/panel/clientes/:id/historial',
    auth: authDuenio(),
  })
}

describe('HistorialClientePage', () => {
  it('muestra cortes y total gastado, y los turnos agrupados por año con su estado', async () => {
    simularClientes()
    renderizar()

    const de2026 = await screen.findByRole('list', { name: 'Turnos de 2026' })
    // textContent: toHaveTextContent normaliza el espacio duro que pone Intl entre "$" y el número.
    expect(screen.getByText('Total gastado').nextElementSibling?.textContent).toBe(formatoPrecio(95000))
    expect(screen.getByText('Cortes').nextElementSibling).toHaveTextContent('10')

    const filas2026 = within(de2026).getAllByRole('listitem')
    expect(filas2026).toHaveLength(5)
    expect(filas2026[0]).toHaveTextContent('20dic')
    expect(filas2026[0]).toHaveTextContent('Barba')
    expect(filas2026[0]).toHaveTextContent('45 min')
    expect(filas2026[0]).toHaveTextContent('Confirmado')
    expect(filas2026[0].textContent).toContain(formatoPrecio(5000))
    expect(filas2026[3]).toHaveTextContent('No vino')
    // Los completados no llevan chip.
    expect(filas2026[2]).not.toHaveTextContent('Completado')

    const de2025 = screen.getByRole('list', { name: 'Turnos de 2025' })
    expect(within(de2025).getAllByRole('listitem')).toHaveLength(2)
  })

  it('"Ver más" pide la página siguiente', async () => {
    const fetchMock = simularClientes({
      historial: (_id, numero) =>
        json(
          200,
          numero === 0
            ? pagina(historialDePrueba.slice(0, 5), 0, 2, 7)
            : pagina(historialDePrueba.slice(5), 1, 2, 7),
        ),
    })
    renderizar()

    await screen.findByRole('list', { name: 'Turnos de 2026' })
    expect(screen.queryByRole('list', { name: 'Turnos de 2025' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ver más' }))

    expect(await screen.findByRole('list', { name: 'Turnos de 2025' })).toBeInTheDocument()
    expect(pedidos(fetchMock)).toContain('GET /api/v1/clientes/5/turnos?page=1&size=20')
  })

  it('404: "No encontramos ese cliente"', async () => {
    simularClientes({ ficha: () => problema(404, { detail: 'No encontramos ese cliente' }) })
    renderizar()

    expect(await screen.findByRole('heading', { name: 'No encontramos ese cliente' })).toBeInTheDocument()
  })
})
