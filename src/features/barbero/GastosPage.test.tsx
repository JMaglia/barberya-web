import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, json, problema, renderConRutas } from '../../test/renderConRutas'
import { GastosPage } from './GastosPage'
import { AHORA, alquiler, pedidos, simularGastos } from './gastosDePrueba'

// Solo se fija Date: los timers siguen siendo reales (toasts, user-event).
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AHORA)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function renderizar(ruta = '/panel/gastos') {
  return renderConRutas(<GastosPage />, { ruta, path: '/panel/gastos', auth: authDuenio() })
}

const urlsGastos = (fetchMock: ReturnType<typeof simularGastos>) =>
  pedidos(fetchMock, 'GET')
    .map((p) => p.url)
    .filter((url) => url.includes('/api/v1/gastos'))

/** Abre el detalle de un gasto desde su fila. */
async function abrir(concepto: string) {
  await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^${concepto},`) }))
  return screen.getByRole('dialog', { name: 'Detalle del gasto' })
}

describe('GastosPage: lista', () => {
  it('agrupa por día con el total de cada día y el total del período (con los fijos)', async () => {
    const fetchMock = simularGastos()
    renderizar()

    const hoy = await screen.findByRole('region', { name: 'Hoy, 15 dic' })
    expect(within(hoy).getByText(/^\$\s5\.700,50$/)).toBeInTheDocument()
    expect(within(hoy).getByRole('button', { name: /^Navajas, Insumos, \$\s4\.500$/ })).toBeInTheDocument()
    expect(
      within(hoy).getByRole('button', { name: /^Lavandina, Limpieza, \$\s1\.200,50$/ }),
    ).toBeInTheDocument()

    const ayer = screen.getByRole('region', { name: 'Ayer, 14 dic' })
    expect(within(ayer).getByRole('button', { name: /^Tijera, Herramientas/ })).toBeInTheDocument()
    // El fijo pagado suma en el total pero no se lista en variables.
    expect(within(ayer).getAllByText(/^\$\s20\.000$/)).toHaveLength(2)
    expect(screen.queryByText(alquiler.descripcion)).not.toBeInTheDocument()

    expect(screen.getByText(/^\$\s125\.700,50$/)).toBeInTheDocument()
    expect(urlsGastos(fetchMock)).toEqual([
      expect.stringMatching(/\/api\/v1\/gastos\?desde=2026-12-15&hasta=2026-12-15$/),
    ])
  })

  it('al cambiar el período pide el rango nuevo y lo deja en la URL', async () => {
    const fetchMock = simularGastos()
    const { router } = renderizar()
    await screen.findByRole('region', { name: 'Hoy, 15 dic' })

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Período' }), 'semana')
    await waitFor(() => expect(urlsGastos(fetchMock).at(-1)).toMatch(/desde=2026-12-14&hasta=2026-12-20$/))
    expect(router.state.location.search).toBe('?periodo=semana')

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Período' }), 'mes')
    await waitFor(() => expect(urlsGastos(fetchMock).at(-1)).toMatch(/desde=2026-12-01&hasta=2026-12-31$/))
  })

  it('toma el período de la URL', async () => {
    const fetchMock = simularGastos()
    renderizar('/panel/gastos?periodo=mes')

    await screen.findByRole('region', { name: 'Hoy, 15 dic' })
    expect(screen.getByRole('combobox', { name: 'Período' })).toHaveValue('mes')
    expect(urlsGastos(fetchMock)).toEqual([expect.stringMatching(/desde=2026-12-01&hasta=2026-12-31$/)])
  })

  it('sin gastos muestra el vacío con el link para registrar uno; la pestaña de fijos está deshabilitada', async () => {
    simularGastos({ gastos: [] })
    renderizar()

    expect(await screen.findByRole('heading', { name: 'Todavía no cargaste gastos' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Registrar un gasto' })).toHaveAttribute(
      'href',
      '/panel/gastos/nuevo',
    )
    expect(screen.getByRole('link', { name: 'Registrar gasto' })).toHaveAttribute(
      'href',
      '/panel/gastos/nuevo',
    )
    expect(screen.getByText(/^\$\s0$/)).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Gastos variables/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: /Gastos fijos/ })).toBeDisabled()
    expect(screen.getByRole('tab', { name: /Gastos fijos/ })).toHaveTextContent('Próximamente')
  })

  it('si solo hay fijos pagados, la lista queda vacía pero el total los suma', async () => {
    simularGastos({ gastos: [alquiler] })
    renderizar()

    expect(await screen.findByRole('heading', { name: 'Todavía no cargaste gastos' })).toBeInTheDocument()
    expect(screen.getByText(/^\$\s100\.000$/)).toBeInTheDocument()
  })

  it('si falla la carga, muestra el error y deja reintentar', async () => {
    let intentos = 0
    simularGastos({
      responder: (url) => {
        if (!url.includes('/api/v1/gastos')) return undefined
        intentos += 1
        return intentos === 1 ? problema(500, { detail: 'Se cayó el servidor' }) : undefined
      },
    })
    renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Se cayó el servidor')
    await userEvent.click(screen.getByRole('button', { name: 'Probá de nuevo' }))
    expect(await screen.findByRole('region', { name: 'Hoy, 15 dic' })).toBeInTheDocument()
  })
})

describe('GastosPage: detalle', () => {
  it('muestra los datos del gasto con la cantidad y el precio unitario', async () => {
    simularGastos()
    renderizar()
    const dialogo = await abrir('Navajas')

    expect(within(dialogo).getByText('Navajas')).toBeInTheDocument()
    expect(within(dialogo).getByText('Insumos')).toBeInTheDocument()
    expect(within(dialogo).getByText('Mar 15 dic 2026')).toBeInTheDocument()
    expect(within(dialogo).getByText(/c\/u/)).toHaveTextContent(/^· \$\s1\.500 c\/u$/)
  })

  it('edita: precarga el gasto y manda solo lo que cambió (vaciar la cantidad la quita)', async () => {
    const fetchMock = simularGastos()
    renderizar()
    const dialogo = await abrir('Navajas')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Editar' }))

    const editar = screen.getByRole('dialog', { name: 'Editar gasto' })
    const monto = await within(editar).findByLabelText('Monto')
    expect(monto).toHaveValue('4500')
    expect(within(editar).getByLabelText('Concepto')).toHaveValue('Navajas')
    expect(within(editar).getByLabelText('Fecha')).toHaveValue('2026-12-15')
    expect(within(editar).getByLabelText('Categoría')).toHaveValue('1')
    expect(within(editar).getByLabelText('Cantidad (opcional)')).toHaveValue('3')

    await userEvent.clear(monto)
    await userEvent.type(monto, '5.000')
    await userEvent.clear(within(editar).getByLabelText('Cantidad (opcional)'))
    await userEvent.selectOptions(within(editar).getByLabelText('Categoría'), 'Herramientas')
    await userEvent.click(within(editar).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Guardamos los cambios')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'PATCH')).toEqual([
      {
        url: expect.stringMatching(/\/api\/v1\/gastos\/3$/),
        body: { monto: 5000, categoriaId: 2, quitarCantidad: true },
      },
    ])
    expect(await screen.findByRole('dialog', { name: 'Detalle del gasto' })).toBeInTheDocument()
  })

  it('editar sin cambios no manda nada', async () => {
    const fetchMock = simularGastos()
    renderizar()
    await userEvent.click(within(await abrir('Lavandina')).getByRole('button', { name: 'Editar' }))
    const editar = screen.getByRole('dialog', { name: 'Editar gasto' })
    await userEvent.click(await within(editar).findByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('No hay cambios para guardar')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'PATCH')).toHaveLength(0)
  })

  it('editar con 400: marca el campo que vino en errores', async () => {
    simularGastos({
      responder: (_, metodo) =>
        metodo === 'PATCH'
          ? problema(400, {
              detail: 'Revisá los datos ingresados',
              errores: { monto: 'El monto puede tener hasta 2 decimales' },
            })
          : undefined,
    })
    renderizar()
    await userEvent.click(within(await abrir('Navajas')).getByRole('button', { name: 'Editar' }))
    const editar = screen.getByRole('dialog', { name: 'Editar gasto' })
    const monto = await within(editar).findByLabelText('Monto')
    await userEvent.clear(monto)
    await userEvent.type(monto, '4600')
    await userEvent.click(within(editar).getByRole('button', { name: 'Guardar cambios' }))

    expect(await within(editar).findByText('El monto puede tener hasta 2 decimales')).toBeInTheDocument()
    expect(monto).toHaveAttribute('aria-invalid', 'true')
  })

  it('borra con confirmación, avisa y cierra', async () => {
    const fetchMock = simularGastos()
    renderizar()
    const dialogo = await abrir('Navajas')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Borrar' }))

    const confirmar = screen.getByRole('dialog', { name: '¿Borrar este gasto?' })
    expect(confirmar).toHaveTextContent(/Navajas/)
    await userEvent.click(within(confirmar).getByRole('button', { name: 'Sí, borrar' }))

    expect(await screen.findByText('Borramos el gasto')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'DELETE').map((p) => p.url)).toEqual([
      expect.stringMatching(/\/api\/v1\/gastos\/3$/),
    ])
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(urlsGastos(fetchMock)).toHaveLength(2)
  })

  it('cancelar el borrado vuelve al detalle sin borrar', async () => {
    const fetchMock = simularGastos()
    renderizar()
    await userEvent.click(within(await abrir('Navajas')).getByRole('button', { name: 'Borrar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.getByRole('dialog', { name: 'Detalle del gasto' })).toBeInTheDocument()
    expect(pedidos(fetchMock, 'DELETE')).toHaveLength(0)
  })

  it('404 al borrar: "No encontramos ese gasto", cierra y relee la lista', async () => {
    const fetchMock = simularGastos({
      responder: (_, metodo) =>
        metodo === 'DELETE' ? problema(404, { detail: 'No encontramos ese gasto' }) : undefined,
    })
    renderizar()
    await userEvent.click(within(await abrir('Navajas')).getByRole('button', { name: 'Borrar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sí, borrar' }))

    expect(await screen.findByText('No encontramos ese gasto')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(urlsGastos(fetchMock)).toHaveLength(2))
  })

  it('404 al editar: avisa y, cuando el gasto desaparece de la lista, cierra el modal', async () => {
    let borrado = false
    simularGastos({
      responder: (url, metodo) => {
        if (metodo === 'PATCH') {
          borrado = true
          return problema(404, { detail: 'No encontramos ese gasto' })
        }
        if (borrado && metodo === 'GET' && url.includes('/api/v1/gastos')) return json(200, [])
        return undefined
      },
    })
    renderizar()
    await userEvent.click(within(await abrir('Navajas')).getByRole('button', { name: 'Editar' }))
    const editar = screen.getByRole('dialog', { name: 'Editar gasto' })
    const concepto = await within(editar).findByLabelText('Concepto')
    await userEvent.type(concepto, ' x')
    await userEvent.click(within(editar).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('No encontramos ese gasto')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await screen.findByRole('heading', { name: 'Todavía no cargaste gastos' })).toBeInTheDocument()
  })
})
