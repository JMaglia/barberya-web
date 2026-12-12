import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, problema, renderConRutas } from '../../test/renderConRutas'
import { pedidos, proveedorSur, simularGastos } from './gastosDePrueba'
import { ProveedoresPage } from './ProveedoresPage'

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderizar() {
  return renderConRutas(<ProveedoresPage />, { ruta: '/panel/configuracion/proveedores', auth: authDuenio() })
}

const listados = (fetchMock: ReturnType<typeof simularGastos>) =>
  pedidos(fetchMock, 'GET').filter((p) => p.url.includes('/api/v1/proveedores?'))

/** Abre el modal de un proveedor desde su fila. */
async function abrir(nombre: string) {
  await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^${nombre}`) }))
  return screen.getByRole('dialog', { name: 'Proveedor' })
}

async function escribir(dialogo: HTMLElement, etiqueta: string, texto: string) {
  const campo = within(dialogo).getByLabelText(etiqueta)
  await userEvent.clear(campo)
  if (texto) await userEvent.type(campo, texto)
}

describe('ProveedoresPage: lista', () => {
  it('lista activos e inactivos (pide incluirInactivos=true)', async () => {
    const fetchMock = simularGastos()
    renderizar()

    expect(await screen.findByRole('button', { name: 'Distribuidora Sur' })).toHaveTextContent('Insumos')
    expect(screen.getByRole('button', { name: 'Mayorista Norte, dado de baja' })).toHaveTextContent(
      'Dado de baja',
    )
    expect(listados(fetchMock).map((p) => p.url)).toEqual([
      expect.stringMatching(/\/api\/v1\/proveedores\?incluirInactivos=true$/),
    ])
  })

  it('sin proveedores muestra el vacío', async () => {
    simularGastos({ proveedores: [] })
    renderizar()

    expect(await screen.findByRole('heading', { name: 'Todavía no tenés proveedores' })).toBeInTheDocument()
  })

  it('si falla la carga, muestra el error y deja reintentar', async () => {
    let intentos = 0
    simularGastos({
      responder: (url) => {
        if (!url.includes('/api/v1/proveedores')) return undefined
        intentos += 1
        return intentos === 1 ? problema(500, { detail: 'Se cayó el servidor' }) : undefined
      },
    })
    renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Se cayó el servidor')
    await userEvent.click(screen.getByRole('button', { name: 'Probá de nuevo' }))
    expect(await screen.findByRole('button', { name: 'Distribuidora Sur' })).toBeInTheDocument()
  })
})

describe('ProveedoresPage: alta', () => {
  it('crea con los opcionales que cargó, avisa y relee', async () => {
    const fetchMock = simularGastos()
    renderizar()
    await screen.findByRole('button', { name: 'Distribuidora Sur' })
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo proveedor' }))

    const dialogo = screen.getByRole('dialog', { name: 'Nuevo proveedor' })
    await escribir(dialogo, 'Nombre', ' Perfumería Centro ')
    await escribir(dialogo, 'Mail (opcional)', 'ventas@centro.com')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar proveedor' }))

    expect(await screen.findByText('Agregamos a Perfumería Centro')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST')).toEqual([
      {
        url: expect.stringMatching(/\/api\/v1\/proveedores$/),
        body: { nombre: 'Perfumería Centro', email: 'ventas@centro.com' },
      },
    ])
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(listados(fetchMock)).toHaveLength(2))
  })

  it.each([
    ['sin nombre', 'Nombre', '', 'Ingresá el nombre del proveedor'],
    ['nombre largo', 'Nombre', 'a'.repeat(121), 'El nombre puede tener hasta 120 caracteres'],
    ['mail inválido', 'Mail (opcional)', 'ventas', 'El mail no es válido'],
    ['teléfono largo', 'Teléfono (opcional)', '1'.repeat(31), 'El teléfono puede tener hasta 30 caracteres'],
  ])('rechaza %s sin pedir nada', async (_, etiqueta, texto, mensaje) => {
    const fetchMock = simularGastos()
    renderizar()
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo proveedor' }))
    const dialogo = screen.getByRole('dialog', { name: 'Nuevo proveedor' })
    await escribir(dialogo, 'Nombre', 'Sur')
    await escribir(dialogo, etiqueta, texto)
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar proveedor' }))

    expect(await within(dialogo).findByText(mensaje)).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST')).toHaveLength(0)
  })

  it('400 del backend: marca el campo que vino en errores', async () => {
    simularGastos({
      responder: (_, metodo) =>
        metodo === 'POST'
          ? problema(400, {
              detail: 'Revisá los datos ingresados',
              errores: { email: 'El mail no es válido' },
            })
          : undefined,
    })
    renderizar()
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo proveedor' }))
    const dialogo = screen.getByRole('dialog', { name: 'Nuevo proveedor' })
    await escribir(dialogo, 'Nombre', 'Sur')
    await escribir(dialogo, 'Mail (opcional)', 'a@b.com')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar proveedor' }))

    expect(await within(dialogo).findByText('El mail no es válido')).toBeInTheDocument()
    expect(within(dialogo).getByLabelText('Mail (opcional)')).toHaveAttribute('aria-invalid', 'true')
  })

  it('429: deshabilita el botón con la cuenta regresiva', async () => {
    simularGastos({
      responder: (_, metodo) =>
        metodo === 'POST'
          ? problema(
              429,
              { codigo: 'DEMASIADOS_INTENTOS', detail: 'Hiciste demasiados intentos' },
              { 'Retry-After': '90' },
            )
          : undefined,
    })
    renderizar()
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo proveedor' }))
    const dialogo = screen.getByRole('dialog', { name: 'Nuevo proveedor' })
    await escribir(dialogo, 'Nombre', 'Sur')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar proveedor' }))

    expect(await within(dialogo).findByRole('alert')).toHaveTextContent('Hiciste demasiados intentos')
    expect(within(dialogo).getByRole('button', { name: /^Probá de nuevo en 1:(30|29)$/ })).toBeDisabled()
  })
})

describe('ProveedoresPage: detalle', () => {
  it('muestra los datos y el link a sus compras', async () => {
    simularGastos()
    renderizar()
    const dialogo = await abrir('Distribuidora Sur')

    expect(dialogo).toHaveTextContent('Insumos')
    expect(dialogo).toHaveTextContent('11 4444 4444')
    expect(dialogo).toHaveTextContent('ventas@sur.com')
    expect(within(dialogo).getByRole('link', { name: 'Ver compras' })).toHaveAttribute(
      'href',
      '/panel/configuracion/proveedores/7',
    )
  })

  it('edita: manda solo lo que cambió y un opcional vaciado como ""', async () => {
    const fetchMock = simularGastos()
    renderizar()
    await userEvent.click(within(await abrir('Distribuidora Sur')).getByRole('button', { name: 'Editar' }))

    const editar = screen.getByRole('dialog', { name: 'Editar proveedor' })
    expect(within(editar).getByLabelText('Nombre')).toHaveValue(proveedorSur.nombre)
    await escribir(editar, 'Rubro (opcional)', '')
    await escribir(editar, 'Notas (opcional)', 'Entrega los martes')
    await userEvent.click(within(editar).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Guardamos los cambios')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'PATCH')).toEqual([
      {
        url: expect.stringMatching(/\/api\/v1\/proveedores\/7$/),
        body: { rubro: '', notas: 'Entrega los martes' },
      },
    ])
    expect(await screen.findByRole('dialog', { name: 'Proveedor' })).toBeInTheDocument()
  })

  it('editar sin cambios no manda nada', async () => {
    const fetchMock = simularGastos()
    renderizar()
    await userEvent.click(within(await abrir('Distribuidora Sur')).getByRole('button', { name: 'Editar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('No hay cambios para guardar')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'PATCH')).toHaveLength(0)
  })

  it('404 al editar: avisa y cierra', async () => {
    simularGastos({
      responder: (_, metodo) =>
        metodo === 'PATCH' ? problema(404, { detail: 'No encontramos ese proveedor' }) : undefined,
    })
    renderizar()
    await userEvent.click(within(await abrir('Distribuidora Sur')).getByRole('button', { name: 'Editar' }))
    const editar = screen.getByRole('dialog', { name: 'Editar proveedor' })
    await userEvent.type(within(editar).getByLabelText('Nombre'), ' SA')
    await userEvent.click(within(editar).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('No encontramos ese proveedor')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('da de baja con confirmación', async () => {
    const fetchMock = simularGastos()
    renderizar()
    await userEvent.click(
      within(await abrir('Distribuidora Sur')).getByRole('button', { name: 'Dar de baja' }),
    )

    const confirmar = screen.getByRole('dialog', { name: '¿Dar de baja este proveedor?' })
    await userEvent.click(within(confirmar).getByRole('button', { name: 'Sí, dar de baja' }))

    expect(await screen.findByText('Diste de baja a Distribuidora Sur')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'DELETE').map((p) => p.url)).toEqual([
      expect.stringMatching(/\/api\/v1\/proveedores\/7$/),
    ])
    await waitFor(() => expect(listados(fetchMock)).toHaveLength(2))
  })

  it('cancelar la baja vuelve al detalle sin pedir nada', async () => {
    const fetchMock = simularGastos()
    renderizar()
    await userEvent.click(
      within(await abrir('Distribuidora Sur')).getByRole('button', { name: 'Dar de baja' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.getByRole('dialog', { name: 'Proveedor' })).toBeInTheDocument()
    expect(pedidos(fetchMock, 'DELETE')).toHaveLength(0)
  })

  it('reactiva uno dado de baja', async () => {
    const fetchMock = simularGastos()
    renderizar()
    const dialogo = await abrir('Mayorista Norte')
    expect(within(dialogo).queryByRole('button', { name: 'Dar de baja' })).not.toBeInTheDocument()
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Reactivar' }))

    expect(await screen.findByText('Reactivamos a Mayorista Norte')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST').map((p) => p.url)).toEqual([
      expect.stringMatching(/\/api\/v1\/proveedores\/8\/reactivar$/),
    ])
  })

  it('404 al dar de baja: avisa y cierra', async () => {
    simularGastos({
      responder: (_, metodo) =>
        metodo === 'DELETE' ? problema(404, { detail: 'No encontramos ese proveedor' }) : undefined,
    })
    renderizar()
    await userEvent.click(
      within(await abrir('Distribuidora Sur')).getByRole('button', { name: 'Dar de baja' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Sí, dar de baja' }))

    expect(await screen.findByText('No encontramos ese proveedor')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
