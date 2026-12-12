import { describe, expect, it } from 'vitest'
import type { ProveedorResponse } from '../../api/types'
import { cambiosGastoFijo, fechaPagoPorDefecto, textoMes, textoVencimiento } from './gastosFijos'
import { cambiosProveedor, pedidoAltaProveedor, valoresProveedor } from './proveedores'

describe('gastos fijos', () => {
  it('textos del mes y del vencimiento', () => {
    expect(textoMes(2026, 12)).toBe('Diciembre 2026')
    expect(textoMes(2027, 1)).toBe('Enero 2027')
    expect(textoVencimiento(10)).toBe('Vence el día 10')
  })

  it('la fecha del pago es el día del fijo en el mes que se paga', () => {
    expect(fechaPagoPorDefecto(2026, 12, 5)).toBe('2026-12-05')
    expect(fechaPagoPorDefecto(2027, 2, 28)).toBe('2027-02-28')
  })

  it('la edición manda solo lo que cambió', () => {
    const fijo = { concepto: 'Luz', monto: 30000, diaDelMes: 10 }
    expect(cambiosGastoFijo({ concepto: 'Luz', monto: 30000, diaDelMes: 10 }, fijo)).toEqual({})
    expect(cambiosGastoFijo({ concepto: 'Luz y gas', monto: 32000.5, diaDelMes: 10 }, fijo)).toEqual({
      concepto: 'Luz y gas',
      monto: 32000.5,
    })
    expect(cambiosGastoFijo({ concepto: 'Luz', monto: 30000, diaDelMes: 28 }, fijo)).toEqual({
      diaDelMes: 28,
    })
  })
})

describe('proveedores', () => {
  const proveedor: ProveedorResponse = {
    id: 7,
    nombre: 'Distribuidora Sur',
    rubro: 'Insumos',
    telefono: '11 4444 4444',
    email: 'ventas@sur.com',
    notas: null,
    activo: true,
  }

  it('el formulario arranca con los datos (null → vacío)', () => {
    expect(valoresProveedor(proveedor)).toEqual({
      nombre: 'Distribuidora Sur',
      rubro: 'Insumos',
      telefono: '11 4444 4444',
      email: 'ventas@sur.com',
      notas: '',
    })
    expect(valoresProveedor(null)).toEqual({ nombre: '', rubro: '', telefono: '', email: '', notas: '' })
  })

  it('el alta no manda los opcionales vacíos', () => {
    expect(pedidoAltaProveedor({ nombre: 'Sur', rubro: '', telefono: '', email: '', notas: '' })).toEqual({
      nombre: 'Sur',
    })
    expect(
      pedidoAltaProveedor({ nombre: 'Sur', rubro: 'Insumos', telefono: '', email: 'a@b.com', notas: '' }),
    ).toEqual({ nombre: 'Sur', rubro: 'Insumos', email: 'a@b.com' })
  })

  it('la edición manda lo que cambió; un opcional vaciado va como "" y el mail se compara sin mayúsculas', () => {
    const iguales = valoresProveedor(proveedor)
    expect(cambiosProveedor(iguales, proveedor)).toEqual({})
    expect(cambiosProveedor({ ...iguales, email: 'VENTAS@sur.com' }, proveedor)).toEqual({})
    expect(cambiosProveedor({ ...iguales, rubro: '', notas: 'Entrega los martes' }, proveedor)).toEqual({
      rubro: '',
      notas: 'Entrega los martes',
    })
    expect(cambiosProveedor({ ...iguales, nombre: 'Sur' }, proveedor)).toEqual({ nombre: 'Sur' })
  })
})
