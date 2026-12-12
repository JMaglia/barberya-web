import { describe, expect, it } from 'vitest'
import type { GastoResponse } from '../../api/types'
import {
  agruparPorDia,
  cambiosGasto,
  leerPeriodo,
  pedidoAltaGasto,
  rangoPeriodo,
  textoRegistrado,
  tituloDia,
  totalGastos,
} from './gastos'

const gasto = (parcial: Partial<GastoResponse>): GastoResponse => ({
  id: 1,
  descripcion: 'Navajas',
  monto: 1000,
  fecha: '2026-12-15',
  cantidad: null,
  precioUnitario: null,
  categoria: { id: 1, nombre: 'Insumos' },
  proveedor: null,
  esFijo: false,
  gastoFijoId: null,
  ...parcial,
})

describe('rangoPeriodo', () => {
  it('hoy es un solo día', () => {
    expect(rangoPeriodo('hoy', '2026-12-15')).toEqual({ desde: '2026-12-15', hasta: '2026-12-15' })
  })

  it('la semana va de lunes a domingo (el domingo cierra la semana)', () => {
    expect(rangoPeriodo('semana', '2026-12-15')).toEqual({ desde: '2026-12-14', hasta: '2026-12-20' })
    expect(rangoPeriodo('semana', '2026-12-20')).toEqual({ desde: '2026-12-14', hasta: '2026-12-20' })
  })

  it('el mes va del 1 al último día, también en diciembre y en febrero', () => {
    expect(rangoPeriodo('mes', '2026-12-15')).toEqual({ desde: '2026-12-01', hasta: '2026-12-31' })
    expect(rangoPeriodo('mes', '2027-02-10')).toEqual({ desde: '2027-02-01', hasta: '2027-02-28' })
    expect(rangoPeriodo('mes', '2028-02-29')).toEqual({ desde: '2028-02-01', hasta: '2028-02-29' })
  })

  it('leerPeriodo toma hoy si la URL no trae uno válido', () => {
    expect(leerPeriodo(null)).toBe('hoy')
    expect(leerPeriodo('año')).toBe('hoy')
    expect(leerPeriodo('mes')).toBe('mes')
  })
})

describe('agruparPorDia', () => {
  it('agrupa en el orden recibido, con título y total por día', () => {
    const grupos = agruparPorDia(
      [
        gasto({ id: 3, fecha: '2026-12-15', monto: 0.1 }),
        gasto({ id: 2, fecha: '2026-12-15', monto: 0.2 }),
        gasto({ id: 1, fecha: '2026-12-14', monto: 500 }),
        gasto({ id: 0, fecha: '2026-12-12', monto: 1500.5 }),
      ],
      '2026-12-15',
    )
    expect(grupos.map(({ fecha, titulo, total, gastos }) => [fecha, titulo, total, gastos.length])).toEqual([
      ['2026-12-15', 'Hoy, 15 dic', 0.3, 2],
      ['2026-12-14', 'Ayer, 14 dic', 500, 1],
      ['2026-12-12', 'Sáb 12 dic', 1500.5, 1],
    ])
  })

  it('totalGastos redondea a centavos', () => {
    expect(totalGastos([gasto({ monto: 0.1 }), gasto({ monto: 0.2 })])).toBe(0.3)
    expect(totalGastos([])).toBe(0)
  })

  it('tituloDia de un día que no es hoy ni ayer', () => {
    expect(tituloDia('2026-12-01', '2026-12-15')).toBe('Mar 1 dic')
  })
})

describe('textoRegistrado', () => {
  it('dice "hoy" o el día del gasto', () => {
    expect(textoRegistrado('2026-12-15', '2026-12-15')).toBe('Se sumó a los gastos de hoy.')
    expect(textoRegistrado('2026-12-14', '2026-12-15')).toBe('Se sumó a los gastos del lun 14 dic.')
  })
})

describe('pedidos', () => {
  const datos = {
    descripcion: 'Navajas',
    monto: 1000,
    fecha: '2026-12-15',
    categoriaId: 1,
    cantidad: null,
    proveedorId: null,
  }

  it('el alta no manda la cantidad vacía', () => {
    expect(pedidoAltaGasto(datos)).toEqual({
      descripcion: 'Navajas',
      monto: 1000,
      fecha: '2026-12-15',
      categoriaId: 1,
    })
    expect(pedidoAltaGasto({ ...datos, cantidad: 3 })).toMatchObject({ cantidad: 3 })
  })

  it('el alta manda el proveedor solo si eligió uno', () => {
    expect(pedidoAltaGasto(datos)).not.toHaveProperty('proveedorId')
    expect(pedidoAltaGasto({ ...datos, proveedorId: 7 })).toMatchObject({ proveedorId: 7 })
  })

  it('la edición manda solo lo que cambió y quita la cantidad si se vació', () => {
    const guardado = gasto({ cantidad: 2, precioUnitario: 500 })
    expect(cambiosGasto({ ...datos, cantidad: 2 }, guardado)).toEqual({})
    expect(cambiosGasto({ ...datos, monto: 1200, categoriaId: 2, cantidad: null }, guardado)).toEqual({
      monto: 1200,
      categoriaId: 2,
      quitarCantidad: true,
    })
    expect(cambiosGasto({ ...datos, cantidad: 4 }, gasto({}))).toEqual({ cantidad: 4 })
  })

  it('la edición cambia el proveedor o lo quita con quitarProveedor', () => {
    const conProveedor = gasto({ proveedor: { id: 7, nombre: 'Distribuidora Sur', activo: false } })
    expect(cambiosGasto({ ...datos, proveedorId: 7 }, conProveedor)).toEqual({})
    expect(cambiosGasto({ ...datos, proveedorId: 8 }, conProveedor)).toEqual({ proveedorId: 8 })
    expect(cambiosGasto(datos, conProveedor)).toEqual({ quitarProveedor: true })
    expect(cambiosGasto({ ...datos, proveedorId: 8 }, gasto({}))).toEqual({ proveedorId: 8 })
    expect(cambiosGasto(datos, gasto({}))).toEqual({})
  })
})
