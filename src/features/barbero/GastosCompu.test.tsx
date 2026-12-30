import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, problema, renderConRutas } from '../../test/renderConRutas'
import { simularVentana } from '../../test/ventana'
import { GastosPage } from './GastosPage'
import { AHORA, alquiler, FIJOS_DEL_MES, GASTOS, navajas, pedidos, simularGastos } from './gastosDePrueba'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AHORA)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function renderizar({ compu = true, ruta = '/panel/gastos' } = {}) {
  const ventana = simularVentana(compu)
  return { ventana, ...renderConRutas(<GastosPage />, { ruta, path: '/panel/gastos', auth: authDuenio() }) }
}

const columna = (nombre: string) => screen.findByRole('region', { name: nombre })
const icono = (fila: HTMLElement) => fila.querySelector('svg')?.getAttribute('class') ?? ''

describe('GastosPage en compu', () => {
  it('muestra las dos columnas a la vez, sin pestañas, cada una con su total, cantidad y alta', async () => {
    simularGastos()
    renderizar()

    const variables = await columna('Gastos variables')
    const fijos = await columna('Gastos fijos')
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()

    expect(await within(variables).findByText('3 gastos')).toBeInTheDocument()
    expect(within(variables).getByText(/^\$\s25\.700,50$/)).toBeInTheDocument()
    expect(within(variables).getByRole('link', { name: 'Registrar gasto variable' })).toHaveAttribute(
      'href',
      '/panel/gastos/nuevo',
    )
    expect(within(variables).queryByText('Alquiler')).not.toBeInTheDocument()

    expect(await within(fijos).findByText('4 gastos')).toBeInTheDocument()
    expect(within(fijos).getByText(/^\$\s108\.000$/)).toBeInTheDocument()
    expect(within(fijos).getByText(/^\$\s45\.000,50$/)).toBeInTheDocument()
    expect(within(fijos).getByRole('link', { name: 'Registrar gasto fijo' })).toHaveAttribute(
      'href',
      '/panel/gastos/nuevo?tipo=fijo',
    )
    for (const boton of screen.getAllByRole('link', { name: /^Registrar gasto/ })) {
      expect(boton).toHaveClass('bg-oro')
    }
  })

  it('el total del período se desglosa en variables y fijos pagados', async () => {
    simularGastos()
    renderizar()

    expect(await screen.findByText(/^\$\s125\.700,50$/)).toBeInTheDocument()
    const [variables, fijos] = within(screen.getByRole('list', { name: 'Desglose' })).getAllByRole('listitem')
    expect(variables).toHaveTextContent(/^Variables \$\s25\.700,50$/)
    expect(fijos).toHaveTextContent(/^Fijos \$\s100\.000$/)
  })

  it('cambiar el período pide el rango nuevo', async () => {
    const fetchMock = simularGastos()
    const { router } = renderizar()
    await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Período' }), 'mes')

    await waitFor(() =>
      expect(pedidos(fetchMock, 'GET').some((p) => p.url.endsWith('desde=2026-12-01&hasta=2026-12-31'))).toBe(
        true,
      ),
    )
    expect(router.state.location.search).toBe('?periodo=mes')
  })

  it('cada fila lleva el ícono y el nombre de su categoría, el proveedor y la fecha', async () => {
    simularGastos({
      gastos: [{ ...navajas, proveedor: { id: 7, nombre: 'Distribuidora Sur', activo: true } }],
    })
    renderizar()

    const fila = await screen.findByRole('button', { name: /^Navajas, Insumos/ })
    expect(fila).toHaveTextContent('Insumos · Distribuidora Sur · Hoy, 15 dic')
    expect(within(fila).getByText('Insumos')).toHaveClass('text-oro-texto')
    expect(icono(fila)).toContain('lucide-package')
    const luz = await screen.findByRole('button', { name: /^Luz, Luz, .*, Pendiente$/ })
    expect(icono(luz)).toContain('lucide-zap')
  })

  it('sin categoría (o un fijo que no se reconoce) dice "Otro"', async () => {
    simularGastos({ gastos: [{ ...navajas, categoria: null }] })
    renderizar()

    const fila = await screen.findByRole('button', { name: /^Navajas, Otro/ })
    expect(within(fila).getByText('Otro')).toBeInTheDocument()
    expect(icono(fila)).toContain('lucide-tag')
    expect(await screen.findByRole('button', { name: /^Seguro, Otro, .*, Pagado$/ })).toBeInTheDocument()
  })

  it('una columna vacía lo dice adentro y la otra se ve igual', async () => {
    simularGastos({ gastos: [alquiler] })
    renderizar()

    const variables = await columna('Gastos variables')
    expect(
      await within(variables).findByRole('heading', { name: /No hay gastos variables/ }),
    ).toBeInTheDocument()
    expect(within(variables).getByRole('link', { name: 'Registrar un gasto' })).toHaveAttribute(
      'href',
      '/panel/gastos/nuevo',
    )
    expect(await screen.findByRole('button', { name: /^Alquiler, / })).toBeInTheDocument()
  })

  it('sin fijos, el vacío va en su columna', async () => {
    simularGastos({ fijosDelMes: { ...FIJOS_DEL_MES, totalPagado: 0, totalPendiente: 0, fijos: [] } })
    renderizar()

    const fijos = await columna('Gastos fijos')
    expect(await within(fijos).findByRole('link', { name: 'Cargar un gasto fijo' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /^Navajas, / })).toBeInTheDocument()
  })

  it('si fallan los fijos, los variables se ven igual y se puede reintentar', async () => {
    let fallar = true
    simularGastos({
      responder: (url) =>
        fallar && url.includes('/gastos-fijos/mes')
          ? problema(500, { detail: 'Se cayó el servidor' })
          : undefined,
    })
    renderizar()

    const fijos = await columna('Gastos fijos')
    expect(await within(fijos).findByRole('alert')).toHaveTextContent('Se cayó el servidor')
    expect(await screen.findByRole('button', { name: /^Navajas, / })).toBeInTheDocument()
    fallar = false
    await userEvent.click(within(fijos).getByRole('button', { name: 'Probá de nuevo' }))
    expect(await within(fijos).findByText('4 gastos')).toBeInTheDocument()
  })

  it('sin el plan Pro, el aviso reemplaza las dos columnas', async () => {
    simularGastos({
      responder: (url) =>
        url.includes('/gastos')
          ? problema(403, { codigo: 'PLAN_INSUFICIENTE', detail: 'Tu plan no incluye gastos' })
          : undefined,
    })
    renderizar()

    // Los fijos pueden fallar antes que los variables: se espera a que el aviso reemplace todo.
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Esta función es del plan Pro' })).toBeInTheDocument()
      expect(screen.queryByRole('region')).not.toBeInTheDocument()
    })
  })

  it('editar un variable manda lo mismo que en el celular', async () => {
    const fetchMock = simularGastos()
    renderizar()
    await userEvent.click(await screen.findByRole('button', { name: /^Navajas, / }))
    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    const editar = screen.getByRole('dialog', { name: 'Editar gasto' })
    await userEvent.selectOptions(await within(editar).findByLabelText('Categoría'), 'Herramientas')
    await userEvent.click(within(editar).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Guardamos los cambios')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'PATCH')).toEqual([
      { url: expect.stringMatching(/\/api\/v1\/gastos\/3$/), body: { categoriaId: 2 } },
    ])
  })

  it('borrar un variable pide confirmar y manda el DELETE', async () => {
    const fetchMock = simularGastos()
    renderizar()
    await userEvent.click(await screen.findByRole('button', { name: /^Navajas, / }))
    await userEvent.click(screen.getByRole('button', { name: 'Borrar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sí, borrar' }))

    expect(await screen.findByText('Borramos el gasto')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'DELETE').map((p) => p.url)).toEqual([expect.stringMatching(/\/gastos\/3$/)])
  })

  it('registrar el pago de un fijo desde su fila', async () => {
    const fetchMock = simularGastos()
    renderizar()
    await userEvent.click(await screen.findByRole('button', { name: 'Registrar pago de Luz' }))
    const dialogo = screen.getByRole('dialog', { name: 'Registrar pago' })
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Registrar pago' }))

    expect(await screen.findByText('Registramos el pago')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST')).toEqual([
      {
        url: expect.stringMatching(/\/api\/v1\/gastos-fijos\/2\/pagos$/),
        body: { anio: 2026, mes: 12, monto: 30000, fecha: '2026-12-10' },
      },
    ])
  })
})

describe('GastosPage al cambiar el ancho', () => {
  it('en el celular siguen las pestañas, una lista por vez', async () => {
    simularGastos({ gastos: GASTOS })
    renderizar({ compu: false })

    expect(await screen.findByRole('region', { name: 'Hoy, 15 dic' })).toBeInTheDocument()
    expect(screen.getAllByRole('tab')).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'Registrar gasto' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Gastos fijos' })).not.toBeInTheDocument()
  })

  it('achicar la ventana no pierde lo que se está editando', async () => {
    simularGastos()
    const { ventana } = renderizar()
    await userEvent.click(await screen.findByRole('button', { name: /^Navajas, / }))
    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    await userEvent.type(await screen.findByLabelText('Concepto'), ' x')
    act(() => ventana.cambiar(false))

    expect(screen.getByRole('tablist')).toBeInTheDocument()
    expect(screen.getByLabelText('Concepto')).toHaveValue('Navajas x')
  })
})
