import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, problema, renderConRutas } from '../../test/renderConRutas'
import { CategoriasGastoPage } from './CategoriasGastoPage'
import { CATEGORIAS, pedidos, simularGastos } from './gastosDePrueba'

afterEach(() => vi.unstubAllGlobals())

function renderizar() {
  return renderConRutas(<CategoriasGastoPage />, {
    ruta: '/panel/configuracion/categorias-gasto',
    auth: authDuenio(),
  })
}

const getCategorias = (fetchMock: ReturnType<typeof simularGastos>) =>
  pedidos(fetchMock, 'GET').filter((p) => p.url.includes('/api/v1/categorias-gasto'))

async function crear(nombre: string) {
  const campo = await screen.findByLabelText('Nueva categoría')
  if (nombre) await userEvent.type(campo, nombre)
  await userEvent.click(screen.getByRole('button', { name: 'Agregar categoría' }))
}

async function abrirRenombrar(nombre: string) {
  await userEvent.click(await screen.findByRole('button', { name: `Renombrar ${nombre}` }))
  return screen.getByRole('dialog', { name: 'Renombrar categoría' })
}

async function abrirBorrar(nombre: string) {
  await userEvent.click(await screen.findByRole('button', { name: `Borrar ${nombre}` }))
  return screen.getByRole('dialog', { name: `¿Borrar ${nombre}?` })
}

describe('CategoriasGastoPage', () => {
  it('lista las categorías en el orden del backend', async () => {
    simularGastos()
    renderizar()

    expect(await screen.findByText('Herramientas')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(
      CATEGORIAS.map((c) => c.nombre),
    )
  })

  it('sin categorías muestra el vacío', async () => {
    simularGastos({ categorias: [] })
    renderizar()

    expect(await screen.findByRole('heading', { name: 'Todavía no tenés categorías' })).toBeInTheDocument()
  })

  it('crea una categoría, limpia el campo y relee la lista', async () => {
    const fetchMock = simularGastos()
    renderizar()
    await screen.findByText('Herramientas')
    await crear('  Productos ')

    expect(await screen.findByText('Agregamos Productos')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST')).toEqual([
      { url: expect.stringMatching(/\/api\/v1\/categorias-gasto$/), body: { nombre: 'Productos' } },
    ])
    expect(screen.getByLabelText('Nueva categoría')).toHaveValue('')
    await waitFor(() => expect(getCategorias(fetchMock)).toHaveLength(2))
  })

  it.each([
    ['vacío', '', 'Ingresá el nombre de la categoría'],
    ['largo', 'a'.repeat(61), 'El nombre puede tener hasta 60 caracteres'],
  ])('rechaza un nombre %s sin pedir nada', async (_, nombre, mensaje) => {
    const fetchMock = simularGastos()
    renderizar()
    await crear(nombre)

    expect(await screen.findByText(mensaje)).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST')).toHaveLength(0)
  })

  it('409 al crear: el nombre repetido se marca en el campo con el detail', async () => {
    simularGastos({
      responder: (_, metodo) =>
        metodo === 'POST'
          ? problema(409, { title: 'Categoría repetida', detail: 'Ya tenés una categoría con ese nombre' })
          : undefined,
    })
    renderizar()
    await crear('insumos')

    expect(await screen.findByText('Ya tenés una categoría con ese nombre')).toBeInTheDocument()
    expect(screen.getByLabelText('Nueva categoría')).toHaveAttribute('aria-invalid', 'true')
  })

  it('400 al crear: marca el nombre con el error del backend', async () => {
    simularGastos({
      responder: (_, metodo) =>
        metodo === 'POST'
          ? problema(400, {
              detail: 'Revisá los datos ingresados',
              errores: { nombre: 'El nombre puede tener hasta 60 caracteres' },
            })
          : undefined,
    })
    renderizar()
    await crear('Productos')

    expect(await screen.findByText('El nombre puede tener hasta 60 caracteres')).toBeInTheDocument()
    expect(screen.getByLabelText('Nueva categoría')).toHaveAttribute('aria-invalid', 'true')
  })

  it('renombra: precarga el nombre, manda el nuevo y cierra', async () => {
    const fetchMock = simularGastos()
    renderizar()
    const dialogo = await abrirRenombrar('Otros')
    const campo = within(dialogo).getByLabelText('Nombre')
    expect(campo).toHaveValue('Otros')

    await userEvent.clear(campo)
    await userEvent.type(campo, 'Varios')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Guardamos los cambios')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'PATCH')).toEqual([
      { url: expect.stringMatching(/\/api\/v1\/categorias-gasto\/4$/), body: { nombre: 'Varios' } },
    ])
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('renombrar sin cambios no manda nada', async () => {
    const fetchMock = simularGastos()
    renderizar()
    const dialogo = await abrirRenombrar('Otros')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('No hay cambios para guardar')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'PATCH')).toHaveLength(0)
  })

  it('409 al renombrar: marca el nombre con el detail', async () => {
    simularGastos({
      responder: (_, metodo) =>
        metodo === 'PATCH'
          ? problema(409, { title: 'Categoría repetida', detail: 'Ya tenés una categoría con ese nombre' })
          : undefined,
    })
    renderizar()
    const dialogo = await abrirRenombrar('Otros')
    const campo = within(dialogo).getByLabelText('Nombre')
    await userEvent.clear(campo)
    await userEvent.type(campo, 'Insumos')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))

    expect(await within(dialogo).findByText('Ya tenés una categoría con ese nombre')).toBeInTheDocument()
    expect(campo).toHaveAttribute('aria-invalid', 'true')
  })

  it('borra con confirmación', async () => {
    const fetchMock = simularGastos()
    renderizar()
    const dialogo = await abrirBorrar('Limpieza')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Sí, borrar' }))

    expect(await screen.findByText('Borramos Limpieza')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'DELETE').map((p) => p.url)).toEqual([
      expect.stringMatching(/\/api\/v1\/categorias-gasto\/3$/),
    ])
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('409 al borrar (tiene gastos): muestra el detail y no cierra', async () => {
    simularGastos({
      responder: (_, metodo) =>
        metodo === 'DELETE'
          ? problema(409, {
              title: 'Categoría en uso',
              detail: 'Esa categoría tiene gastos cargados y no se puede borrar',
            })
          : undefined,
    })
    renderizar()
    const dialogo = await abrirBorrar('Insumos')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Sí, borrar' }))

    expect(await within(dialogo).findByRole('alert')).toHaveTextContent(
      'Esa categoría tiene gastos cargados y no se puede borrar',
    )
    expect(screen.getByRole('dialog', { name: '¿Borrar Insumos?' })).toBeInTheDocument()
  })

  it('404 al borrar: avisa con el detail y cierra', async () => {
    simularGastos({
      responder: (_, metodo) =>
        metodo === 'DELETE' ? problema(404, { detail: 'No encontramos esa categoría' }) : undefined,
    })
    renderizar()
    const dialogo = await abrirBorrar('Insumos')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Sí, borrar' }))

    expect(await screen.findByText('No encontramos esa categoría')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
