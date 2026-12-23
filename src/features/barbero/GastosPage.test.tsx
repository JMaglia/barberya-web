import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, json, problema, renderConRutas } from '../../test/renderConRutas'
import { GastosPage } from './GastosPage'
import {
  AHORA,
  alquiler,
  FIJOS_DEL_MES,
  fijoLuz,
  navajas,
  pedidos,
  proveedorNorte,
  proveedorSur,
  simularGastos,
} from './gastosDePrueba'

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
  it('"Volver" lleva a Inicio', async () => {
    simularGastos()
    renderizar()

    expect(await screen.findByRole('link', { name: 'Volver' })).toHaveAttribute('href', '/panel')
  })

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

  it('sin gastos muestra el vacío con el link para registrar uno; arranca en la pestaña de variables', async () => {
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
    expect(screen.getByRole('tab', { name: /Gastos fijos/ })).toHaveAttribute('aria-selected', 'false')
  })

  it('si solo hay fijos pagados, la lista queda vacía pero el total los suma (y no dice "todavía no cargaste")', async () => {
    simularGastos({ gastos: [alquiler] })
    renderizar()

    expect(
      await screen.findByRole('heading', { name: 'No hay gastos variables en este período' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Todavía no cargaste gastos')).not.toBeInTheDocument()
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

describe('GastosPage: proveedor en la edición', () => {
  it('ofrece los activos; quitar el proveedor manda quitarProveedor', async () => {
    const fetchMock = simularGastos({
      gastos: [{ ...navajas, proveedor: { id: 7, nombre: 'Distribuidora Sur', activo: true } }],
    })
    renderizar()
    const dialogo = await abrir('Navajas')
    expect(within(dialogo).getByText('Distribuidora Sur')).toBeInTheDocument()
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Editar' }))

    const editar = screen.getByRole('dialog', { name: 'Editar gasto' })
    const proveedor = await within(editar).findByLabelText('Proveedor (opcional)')
    expect(proveedor).toHaveValue('7')
    expect(
      within(proveedor)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Sin proveedor', 'Distribuidora Sur'])
    await userEvent.selectOptions(proveedor, 'Sin proveedor')
    await userEvent.click(within(editar).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Guardamos los cambios')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'PATCH')[0].body).toEqual({ quitarProveedor: true })
  })

  it('un proveedor dado de baja aparece como opción y se puede dejar sin mandarlo', async () => {
    const fetchMock = simularGastos({
      gastos: [{ ...navajas, proveedor: { id: 8, nombre: proveedorNorte.nombre, activo: false } }],
    })
    renderizar()
    await userEvent.click(within(await abrir('Navajas')).getByRole('button', { name: 'Editar' }))
    const editar = screen.getByRole('dialog', { name: 'Editar gasto' })
    const proveedor = await within(editar).findByLabelText('Proveedor (opcional)')

    expect(proveedor).toHaveValue('8')
    expect(
      within(proveedor).getByRole('option', { name: 'Mayorista Norte (dado de baja)' }),
    ).toBeInTheDocument()
    await userEvent.type(within(editar).getByLabelText('Concepto'), ' x')
    await userEvent.click(within(editar).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Guardamos los cambios')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'PATCH')[0].body).toEqual({ descripcion: 'Navajas x' })
  })

  it('elegir otro proveedor manda su id', async () => {
    const fetchMock = simularGastos()
    renderizar()
    await userEvent.click(within(await abrir('Navajas')).getByRole('button', { name: 'Editar' }))
    const editar = screen.getByRole('dialog', { name: 'Editar gasto' })
    await userEvent.selectOptions(
      await within(editar).findByLabelText('Proveedor (opcional)'),
      proveedorSur.nombre,
    )
    await userEvent.click(within(editar).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Guardamos los cambios')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'PATCH')[0].body).toEqual({ proveedorId: 7 })
  })
})

const RUTA_FIJOS = '/panel/gastos?tipo=fijos'

const urlsFijos = (fetchMock: ReturnType<typeof simularGastos>) =>
  pedidos(fetchMock, 'GET')
    .map((p) => p.url)
    .filter((url) => url.includes('/api/v1/gastos-fijos'))

/** Abre el detalle de un fijo desde su fila. */
async function abrirFijo(concepto: string) {
  await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^${concepto},`) }))
  return screen.getByRole('dialog', { name: 'Detalle del gasto fijo' })
}

/** "Registrar pago" de la fila de un fijo pendiente. */
async function pagarDesdeFila(concepto: string) {
  await userEvent.click(await screen.findByRole('button', { name: `Registrar pago de ${concepto}` }))
  return screen.getByRole('dialog', { name: 'Registrar pago' })
}

describe('GastosPage: gastos fijos', () => {
  it('la pestaña muestra el mes con los totales y cada fijo con su estado', async () => {
    const fetchMock = simularGastos()
    renderizar(RUTA_FIJOS)

    const panel = await screen.findByRole('tabpanel', { name: 'Gastos fijos' })
    expect(screen.getByRole('tab', { name: /Gastos fijos/ })).toHaveAttribute('aria-selected', 'true')
    expect(await within(panel).findByRole('heading', { name: 'Diciembre 2026' })).toBeInTheDocument()
    expect(within(panel).getByText(/^\$\s108\.000$/)).toBeInTheDocument()
    expect(within(panel).getByText(/^\$\s45\.000,50$/)).toBeInTheDocument()

    expect(within(panel).getByRole('button', { name: /^Luz, \$\s30\.000, Pendiente$/ })).toHaveTextContent(
      'Vence el día 10',
    )
    expect(
      within(panel).getByRole('button', { name: /^Alquiler, \$\s100\.000, Pagado$/ }),
    ).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: /^Seguro, / })).toHaveTextContent('Dado de baja')
    // Solo los pendientes activos se pueden pagar desde la fila.
    expect(
      within(panel)
        .getAllByRole('button', { name: /^Registrar pago de/ })
        .map((b) => b.textContent),
    ).toEqual(['Registrar pago', 'Registrar pago'])
    expect(
      within(panel).queryByRole('button', { name: 'Registrar pago de Alquiler' }),
    ).not.toBeInTheDocument()
    expect(within(panel).getByRole('link', { name: 'Nuevo gasto fijo' })).toHaveAttribute(
      'href',
      '/panel/gastos/nuevo?tipo=fijo',
    )
    expect(urlsFijos(fetchMock)).toEqual([expect.stringMatching(/\/api\/v1\/gastos-fijos\/mes$/)])
    // La lista de variables no se muestra en esta pestaña.
    expect(screen.queryByRole('region', { name: 'Hoy, 15 dic' })).not.toBeInTheDocument()
  })

  it('cambiar de pestaña la deja en la URL', async () => {
    simularGastos()
    const { router } = renderizar()
    await screen.findByRole('region', { name: 'Hoy, 15 dic' })

    await userEvent.click(screen.getByRole('tab', { name: /Gastos fijos/ }))
    expect(await screen.findByRole('heading', { name: 'Diciembre 2026' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?tipo=fijos')

    await userEvent.click(screen.getByRole('tab', { name: /Gastos variables/ }))
    expect(await screen.findByRole('region', { name: 'Hoy, 15 dic' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('')
  })

  it('sin fijos muestra el vacío con el link para cargar uno', async () => {
    simularGastos({ fijosDelMes: { ...FIJOS_DEL_MES, totalPagado: 0, totalPendiente: 0, fijos: [] } })
    renderizar(RUTA_FIJOS)

    expect(
      await screen.findByRole('heading', { name: 'Todavía no cargaste gastos fijos' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cargar un gasto fijo' })).toHaveAttribute(
      'href',
      '/panel/gastos/nuevo?tipo=fijo',
    )
  })

  it('si falla la carga, muestra el error y deja reintentar', async () => {
    let intentos = 0
    simularGastos({
      responder: (url) => {
        if (!url.includes('/gastos-fijos/mes')) return undefined
        intentos += 1
        return intentos === 1 ? problema(500, { detail: 'Se cayó el servidor' }) : undefined
      },
    })
    renderizar(RUTA_FIJOS)

    expect(await screen.findByRole('alert')).toHaveTextContent('Se cayó el servidor')
    await userEvent.click(screen.getByRole('button', { name: 'Probá de nuevo' }))
    expect(await screen.findByRole('heading', { name: 'Diciembre 2026' })).toBeInTheDocument()
  })

  it('pagar: precarga el monto y la fecha, manda el mes y relee fijos y gastos', async () => {
    const fetchMock = simularGastos()
    renderizar(RUTA_FIJOS)
    const dialogo = await pagarDesdeFila('Luz')

    const monto = within(dialogo).getByLabelText('Monto')
    expect(monto).toHaveValue('30000')
    expect(within(dialogo).getByLabelText('Fecha')).toHaveValue('2026-12-10')
    await userEvent.clear(monto)
    await userEvent.type(monto, '31.250,75')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Registrar pago' }))

    expect(await screen.findByText('Registramos el pago')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST')).toEqual([
      {
        url: expect.stringMatching(/\/api\/v1\/gastos-fijos\/2\/pagos$/),
        body: { anio: 2026, mes: 12, monto: 31250.75, fecha: '2026-12-10' },
      },
    ])
    expect(await screen.findByRole('dialog', { name: 'Detalle del gasto fijo' })).toBeInTheDocument()
    await waitFor(() => expect(urlsFijos(fetchMock)).toHaveLength(2))
    expect(urlsGastos(fetchMock).some((url) => url.includes('/api/v1/gastos?'))).toBe(true)
  })

  it('pagar desde el detalle de un pendiente', async () => {
    const fetchMock = simularGastos()
    renderizar(RUTA_FIJOS)
    const dialogo = await abrirFijo('Internet')
    expect(dialogo).toHaveTextContent('Vence el día 20')
    expect(within(dialogo).getByText('Pendiente')).toBeInTheDocument()
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Registrar pago' }))

    const pago = screen.getByRole('dialog', { name: 'Registrar pago' })
    expect(within(pago).getByLabelText('Monto')).toHaveValue('15000,50')
    await userEvent.click(within(pago).getByRole('button', { name: 'Registrar pago' }))

    expect(await screen.findByText('Registramos el pago')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST')[0].body).toEqual({
      anio: 2026,
      mes: 12,
      monto: 15000.5,
      fecha: '2026-12-20',
    })
  })

  it('409 al pagar (ya estaba pagado): muestra el detail y relee la lista', async () => {
    const fetchMock = simularGastos({
      responder: (url, metodo) =>
        metodo === 'POST' && url.endsWith('/pagos')
          ? problema(409, {
              title: 'Gasto fijo ya registrado',
              detail: 'Ese gasto fijo ya está registrado este mes',
            })
          : undefined,
    })
    renderizar(RUTA_FIJOS)
    const dialogo = await pagarDesdeFila('Luz')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Registrar pago' }))

    expect(await within(dialogo).findByRole('alert')).toHaveTextContent(
      'Ese gasto fijo ya está registrado este mes',
    )
    await waitFor(() => expect(urlsFijos(fetchMock)).toHaveLength(2))
  })

  it('400 al pagar: marca la fecha que vino en errores', async () => {
    simularGastos({
      responder: (url, metodo) =>
        metodo === 'POST' && url.endsWith('/pagos')
          ? problema(400, {
              detail: 'Revisá los datos ingresados',
              errores: { fecha: 'La fecha tiene que ser del mes que estás pagando' },
            })
          : undefined,
    })
    renderizar(RUTA_FIJOS)
    const dialogo = await pagarDesdeFila('Luz')
    const fecha = within(dialogo).getByLabelText('Fecha')
    await userEvent.clear(fecha)
    await userEvent.type(fecha, '2026-11-30')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Registrar pago' }))

    expect(
      await within(dialogo).findByText('La fecha tiene que ser del mes que estás pagando'),
    ).toBeInTheDocument()
    expect(fecha).toHaveAttribute('aria-invalid', 'true')
  })

  it('valida el monto del pago sin pedir nada', async () => {
    const fetchMock = simularGastos()
    renderizar(RUTA_FIJOS)
    const dialogo = await pagarDesdeFila('Luz')
    await userEvent.clear(within(dialogo).getByLabelText('Monto'))
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Registrar pago' }))

    expect(await within(dialogo).findByText('Ingresá el monto')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST')).toHaveLength(0)
  })

  it('429 al pagar: deshabilita el botón con la cuenta regresiva', async () => {
    simularGastos({
      responder: (url, metodo) =>
        metodo === 'POST' && url.endsWith('/pagos')
          ? problema(
              429,
              { codigo: 'DEMASIADOS_INTENTOS', detail: 'Hiciste demasiados intentos' },
              { 'Retry-After': '90' },
            )
          : undefined,
    })
    renderizar(RUTA_FIJOS)
    const dialogo = await pagarDesdeFila('Luz')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Registrar pago' }))

    expect(await within(dialogo).findByRole('alert')).toHaveTextContent('Hiciste demasiados intentos')
    expect(within(dialogo).getByRole('button', { name: /^Probá de nuevo en 1:(30|29)$/ })).toBeDisabled()
  })

  it('404 al pagar (lo dieron de baja): avisa y cierra', async () => {
    simularGastos({
      responder: (url, metodo) =>
        metodo === 'POST' && url.endsWith('/pagos')
          ? problema(404, { detail: 'No encontramos ese gasto fijo' })
          : undefined,
    })
    renderizar(RUTA_FIJOS)
    const dialogo = await pagarDesdeFila('Luz')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Registrar pago' }))

    expect(await screen.findByText('No encontramos ese gasto fijo')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('detalle de un pagado: muestra el pago y deja deshacerlo con confirmación', async () => {
    const fetchMock = simularGastos()
    renderizar(RUTA_FIJOS)
    const dialogo = await abrirFijo('Alquiler')
    expect(within(dialogo).getByText('Pagado')).toBeInTheDocument()
    expect(dialogo).toHaveTextContent('Lun 14 dic 2026')
    expect(within(dialogo).queryByRole('button', { name: 'Registrar pago' })).not.toBeInTheDocument()
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Deshacer pago' }))

    const confirmar = screen.getByRole('dialog', { name: '¿Deshacer el pago?' })
    expect(confirmar).toHaveTextContent(/Alquiler/)
    await userEvent.click(within(confirmar).getByRole('button', { name: 'Sí, deshacer' }))

    expect(await screen.findByText('Deshicimos el pago')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'DELETE').map((p) => p.url)).toEqual([
      expect.stringMatching(/\/api\/v1\/gastos-fijos\/1\/pagos\/9$/),
    ])
    await waitFor(() => expect(urlsFijos(fetchMock)).toHaveLength(2))
  })

  it('404 al deshacer: avisa y cierra', async () => {
    simularGastos({
      responder: (_, metodo) =>
        metodo === 'DELETE' ? problema(404, { detail: 'No encontramos ese pago' }) : undefined,
    })
    renderizar(RUTA_FIJOS)
    await userEvent.click(within(await abrirFijo('Alquiler')).getByRole('button', { name: 'Deshacer pago' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sí, deshacer' }))

    expect(await screen.findByText('No encontramos ese pago')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('un dado de baja con pago solo deja deshacer el pago', async () => {
    simularGastos()
    renderizar(RUTA_FIJOS)
    const dialogo = await abrirFijo('Seguro')

    expect(within(dialogo).getByText('Dado de baja')).toBeInTheDocument()
    expect(within(dialogo).getByRole('button', { name: 'Deshacer pago' })).toBeInTheDocument()
    expect(within(dialogo).queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument()
    expect(within(dialogo).queryByRole('button', { name: 'Dar de baja' })).not.toBeInTheDocument()
  })

  it('edita: precarga el fijo y manda solo lo que cambió', async () => {
    const fetchMock = simularGastos()
    renderizar(RUTA_FIJOS)
    await userEvent.click(within(await abrirFijo('Luz')).getByRole('button', { name: 'Editar' }))

    const editar = screen.getByRole('dialog', { name: 'Editar gasto fijo' })
    expect(within(editar).getByLabelText('Concepto')).toHaveValue('Luz')
    expect(within(editar).getByLabelText('Monto')).toHaveValue('30000')
    const dia = within(editar).getByLabelText('Día del mes')
    expect(dia).toHaveValue('10')
    await userEvent.clear(dia)
    await userEvent.type(dia, '12')
    await userEvent.click(within(editar).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Guardamos los cambios')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'PATCH')).toEqual([
      { url: expect.stringMatching(/\/api\/v1\/gastos-fijos\/2$/), body: { diaDelMes: 12 } },
    ])
    expect(await screen.findByRole('dialog', { name: 'Detalle del gasto fijo' })).toBeInTheDocument()
  })

  it('editar sin cambios no manda nada; un día fuera de rango no se manda', async () => {
    const fetchMock = simularGastos()
    renderizar(RUTA_FIJOS)
    await userEvent.click(within(await abrirFijo('Luz')).getByRole('button', { name: 'Editar' }))
    const editar = screen.getByRole('dialog', { name: 'Editar gasto fijo' })
    await userEvent.click(within(editar).getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByText('No hay cambios para guardar')).toBeInTheDocument()

    const dia = within(editar).getByLabelText('Día del mes')
    await userEvent.clear(dia)
    await userEvent.type(dia, '31')
    await userEvent.click(within(editar).getByRole('button', { name: 'Guardar cambios' }))
    expect(await within(editar).findByText('El día del mes tiene que ser entre 1 y 28')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'PATCH')).toHaveLength(0)
  })

  it('404 al editar: avisa con el detail', async () => {
    simularGastos({
      responder: (_, metodo) =>
        metodo === 'PATCH' ? problema(404, { detail: 'No encontramos ese gasto fijo' }) : undefined,
    })
    renderizar(RUTA_FIJOS)
    await userEvent.click(within(await abrirFijo('Luz')).getByRole('button', { name: 'Editar' }))
    const editar = screen.getByRole('dialog', { name: 'Editar gasto fijo' })
    await userEvent.type(within(editar).getByLabelText('Concepto'), ' y gas')
    await userEvent.click(within(editar).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('No encontramos ese gasto fijo')).toBeInTheDocument()
  })

  it('da de baja con confirmación, avisa y cierra', async () => {
    let dadoDeBaja = false
    const fetchMock = simularGastos({
      responder: (url, metodo) => {
        if (metodo === 'DELETE') {
          dadoDeBaja = true
          return undefined
        }
        if (dadoDeBaja && url.endsWith('/gastos-fijos/mes')) {
          return json(200, {
            ...FIJOS_DEL_MES,
            fijos: FIJOS_DEL_MES.fijos.filter((f) => f.gastoFijoId !== fijoLuz.gastoFijoId),
          })
        }
        return undefined
      },
    })
    renderizar(RUTA_FIJOS)
    await userEvent.click(within(await abrirFijo('Luz')).getByRole('button', { name: 'Dar de baja' }))

    const confirmar = screen.getByRole('dialog', { name: '¿Dar de baja este gasto fijo?' })
    expect(confirmar).toHaveTextContent(/los pagos que ya registraste quedan/i)
    await userEvent.click(within(confirmar).getByRole('button', { name: 'Sí, dar de baja' }))

    expect(await screen.findByText('Diste de baja Luz')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'DELETE').map((p) => p.url)).toEqual([
      expect.stringMatching(/\/api\/v1\/gastos-fijos\/2$/),
    ])
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Luz,/ })).not.toBeInTheDocument())
  })

  it('cancelar la baja vuelve al detalle sin pedir nada', async () => {
    const fetchMock = simularGastos()
    renderizar(RUTA_FIJOS)
    await userEvent.click(within(await abrirFijo('Luz')).getByRole('button', { name: 'Dar de baja' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.getByRole('dialog', { name: 'Detalle del gasto fijo' })).toBeInTheDocument()
    expect(pedidos(fetchMock, 'DELETE')).toHaveLength(0)
  })
})
