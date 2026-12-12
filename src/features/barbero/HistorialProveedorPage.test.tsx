import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, problema, renderConRutas } from '../../test/renderConRutas'
import { AHORA, HISTORIAL_SUR, pedidos, simularGastos } from './gastosDePrueba'
import { HistorialProveedorPage } from './HistorialProveedorPage'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AHORA)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function renderizar(ruta = '/panel/configuracion/proveedores/7') {
  return renderConRutas(<HistorialProveedorPage />, {
    ruta,
    path: '/panel/configuracion/proveedores/:id',
    auth: authDuenio(),
  })
}

describe('HistorialProveedorPage', () => {
  it('muestra el total, la cantidad de compras y la lista por día', async () => {
    const fetchMock = simularGastos()
    renderizar()

    expect(await screen.findByRole('heading', { name: 'Distribuidora Sur' })).toBeInTheDocument()
    expect(screen.getByText(/^\$\s24\.500$/)).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Hoy, 15 dic' })).getByRole('button', { name: /^Navajas,/ }),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Ayer, 14 dic' })).getByRole('button', { name: /^Tijera,/ }),
    ).toBeInTheDocument()
    expect(pedidos(fetchMock, 'GET').map((p) => p.url)).toContainEqual(
      expect.stringMatching(/\/api\/v1\/proveedores\/7\/gastos$/),
    )
  })

  it('tocar una compra abre su detalle', async () => {
    simularGastos()
    renderizar()
    await userEvent.click(await screen.findByRole('button', { name: /^Navajas,/ }))

    const dialogo = screen.getByRole('dialog', { name: 'Detalle del gasto' })
    expect(within(dialogo).getByText('Distribuidora Sur')).toBeInTheDocument()
  })

  it('un proveedor dado de baja muestra la marca; sin compras, el vacío', async () => {
    simularGastos({
      historial: {
        proveedor: { id: 8, nombre: 'Mayorista Norte', activo: false },
        totalGastado: 0,
        cantidadCompras: 0,
        gastos: [],
      },
    })
    renderizar('/panel/configuracion/proveedores/8')

    expect(await screen.findByRole('heading', { name: 'Mayorista Norte' })).toBeInTheDocument()
    expect(screen.getByText('Dado de baja')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Todavía no le compraste nada' })).toBeInTheDocument()
  })

  it('404: "No encontramos ese proveedor" con el link a proveedores', async () => {
    simularGastos({
      responder: (url) =>
        url.endsWith('/gastos') && url.includes('/proveedores/')
          ? problema(404, { detail: 'No encontramos ese proveedor' })
          : undefined,
    })
    renderizar('/panel/configuracion/proveedores/99')

    expect(await screen.findByRole('heading', { name: 'No encontramos ese proveedor' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir a proveedores' })).toHaveAttribute(
      'href',
      '/panel/configuracion/proveedores',
    )
  })

  it('un id inválido en la URL no pide nada', async () => {
    const fetchMock = simularGastos()
    renderizar('/panel/configuracion/proveedores/abc')

    expect(await screen.findByRole('heading', { name: 'No encontramos ese proveedor' })).toBeInTheDocument()
    expect(pedidos(fetchMock, 'GET').some((p) => p.url.includes('/proveedores/'))).toBe(false)
  })

  it('otro error: muestra el detail y deja reintentar', async () => {
    let intentos = 0
    simularGastos({
      responder: (url) => {
        if (!url.endsWith('/proveedores/7/gastos')) return undefined
        intentos += 1
        return intentos === 1 ? problema(500, { detail: 'Se cayó el servidor' }) : undefined
      },
    })
    renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Se cayó el servidor')
    await userEvent.click(screen.getByRole('button', { name: 'Probá de nuevo' }))
    expect(await screen.findByRole('heading', { name: HISTORIAL_SUR.proveedor.nombre })).toBeInTheDocument()
  })
})
