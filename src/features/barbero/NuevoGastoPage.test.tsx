import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, problema, renderConRutas } from '../../test/renderConRutas'
import { AHORA, pedidos, simularGastos } from './gastosDePrueba'
import { NuevoGastoPage } from './NuevoGastoPage'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AHORA)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function renderizar() {
  return renderConRutas(<NuevoGastoPage />, { ruta: '/panel/gastos/nuevo', auth: authDuenio() })
}

async function escribir(etiqueta: string, texto: string) {
  const campo = screen.getByLabelText(etiqueta)
  await userEvent.clear(campo)
  if (texto) await userEvent.type(campo, texto)
}

async function llenar({
  concepto = 'Navajas',
  monto = '4.500',
  categoria = 'Insumos',
  cantidad,
  fecha,
}: { concepto?: string; monto?: string; categoria?: string; cantidad?: string; fecha?: string } = {}) {
  await screen.findByLabelText('Concepto')
  await escribir('Concepto', concepto)
  await escribir('Monto', monto)
  if (cantidad !== undefined) await escribir('Cantidad (opcional)', cantidad)
  if (fecha !== undefined) await escribir('Fecha', fecha)
  if (categoria) await userEvent.selectOptions(screen.getByLabelText('Categoría'), categoria)
}

const guardar = () => userEvent.click(screen.getByRole('button', { name: 'Guardar gasto' }))

describe('NuevoGastoPage: formulario', () => {
  it('arranca con hoy, cantidad 1 y las categorías para elegir', async () => {
    simularGastos()
    renderizar()

    expect(await screen.findByRole('heading', { name: 'Nuevo gasto' })).toBeInTheDocument()
    expect(screen.getByText('Registrá un gasto de la barbería')).toBeInTheDocument()
    expect(await screen.findByLabelText('Fecha')).toHaveValue('2026-12-15')
    expect(screen.getByLabelText('Cantidad (opcional)')).toHaveValue('1')
    expect(screen.getByLabelText('Categoría')).toHaveValue('')
    expect(
      within(screen.getByLabelText('Categoría'))
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Elegí una categoría', 'Herramientas', 'Insumos', 'Limpieza', 'Otros'])
  })

  it.each([
    ['concepto vacío', { concepto: '' }, 'Ingresá qué se compró'],
    ['concepto largo', { concepto: 'a'.repeat(201) }, 'La descripción puede tener hasta 200 caracteres'],
    ['monto vacío', { monto: '' }, 'Ingresá el monto'],
    ['monto cero', { monto: '0' }, 'El monto tiene que ser mayor a 0'],
    ['monto con 3 decimales', { monto: '10,555' }, 'El monto puede tener hasta 2 decimales'],
    ['monto que no es número', { monto: 'mil' }, 'El monto no es válido'],
    ['sin categoría', { categoria: '' }, 'Elegí una categoría'],
    ['cantidad con decimales', { cantidad: '1,5' }, 'Ingresá la cantidad sin decimales'],
    ['cantidad cero', { cantidad: '0' }, 'La cantidad tiene que ser mayor a 0'],
  ])('rechaza %s sin pedir nada', async (_, datos, mensaje) => {
    const fetchMock = simularGastos()
    renderizar()
    await llenar(datos)
    await guardar()

    // Con selector: "Elegí una categoría" también es la primera opción del select.
    expect(await screen.findByText(mensaje, { selector: 'p' })).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST')).toHaveLength(0)
  })

  it('400 del backend: marca los campos de errores', async () => {
    simularGastos({
      responder: (_, metodo) =>
        metodo === 'POST'
          ? problema(400, {
              detail: 'Revisá los datos ingresados',
              errores: { descripcion: 'Ingresá qué se compró', fecha: 'Ingresá la fecha' },
            })
          : undefined,
    })
    renderizar()
    await llenar()
    await guardar()

    expect(await screen.findByText('Ingresá la fecha')).toBeInTheDocument()
    expect(screen.getByLabelText('Concepto')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('404 de categoría: muestra el detail como error general', async () => {
    simularGastos({
      responder: (_, metodo) =>
        metodo === 'POST' ? problema(404, { detail: 'No encontramos esa categoría' }) : undefined,
    })
    renderizar()
    await llenar()
    await guardar()

    expect(await screen.findByRole('alert')).toHaveTextContent('No encontramos esa categoría')
  })

  it('429: muestra el detail y deshabilita el botón con la cuenta regresiva', async () => {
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
    await llenar()
    await guardar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Hiciste demasiados intentos')
    expect(screen.getByRole('button', { name: /^Probá de nuevo en 1:(30|29)$/ })).toBeDisabled()
  })

  it('sin categorías avisa y deja ir a crearlas', async () => {
    simularGastos({ categorias: [] })
    renderizar()

    expect(await screen.findByRole('link', { name: 'Creá una' })).toHaveAttribute(
      'href',
      '/panel/configuracion/categorias-gasto',
    )
  })
})

describe('NuevoGastoPage: gasto registrado', () => {
  it('guarda (monto con miles, sin cantidad) y muestra "Gasto registrado" con los datos', async () => {
    const fetchMock = simularGastos()
    renderizar()
    await llenar({ concepto: '  Navajas ', monto: '4.500,50', cantidad: '' })
    await guardar()

    expect(await screen.findByRole('heading', { name: 'Gasto registrado' })).toBeInTheDocument()
    expect(screen.getByText('Se sumó a los gastos de hoy.')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST')).toEqual([
      {
        url: expect.stringMatching(/\/api\/v1\/gastos$/),
        body: { descripcion: 'Navajas', monto: 4500.5, fecha: '2026-12-15', categoriaId: 1 },
      },
    ])
    expect(screen.getByText('Navajas')).toBeInTheDocument()
    expect(screen.getByText('Insumos')).toBeInTheDocument()
    expect(screen.getByText(/^\$\s4\.500,50$/)).toBeInTheDocument()
    expect(screen.getByText('Mar 15 dic 2026')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a mis gastos' })).toHaveAttribute('href', '/panel/gastos')
  })

  it('con otra fecha y cantidad, las manda y lo dice en la bajada', async () => {
    const fetchMock = simularGastos()
    renderizar()
    await llenar({ fecha: '2026-12-14', cantidad: '3' })
    await guardar()

    expect(await screen.findByText('Se sumó a los gastos del lun 14 dic.')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST')[0].body).toEqual({
      descripcion: 'Navajas',
      monto: 4500,
      fecha: '2026-12-14',
      categoriaId: 1,
      cantidad: 3,
    })
  })

  it('"Registrar otro gasto" vuelve al formulario vacío', async () => {
    simularGastos()
    renderizar()
    await llenar()
    await guardar()
    await userEvent.click(await screen.findByRole('button', { name: 'Registrar otro gasto' }))

    expect(await screen.findByLabelText('Concepto')).toHaveValue('')
    expect(screen.getByLabelText('Monto')).toHaveValue('')
    expect(screen.getByLabelText('Categoría')).toHaveValue('')
  })
})
