import { describe, expect, it } from 'vitest'
import { formatoPrecio, normalizarPrecio, precioParaEditar } from './formatoPrecio'

// Intl separa el "$" con un espacio duro (\s lo incluye).
const sinEspacioDuro = (texto: string) => texto.replace(/\s/g, ' ')

describe('formatoPrecio', () => {
  it.each([
    [8000, '$ 8.000'],
    [8500.5, '$ 8.500,50'],
    [12500.75, '$ 12.500,75'],
    [900, '$ 900'],
  ])('%d → %s', (precio, esperado) => {
    expect(sinEspacioDuro(formatoPrecio(precio))).toBe(esperado)
  })
})

describe('normalizarPrecio', () => {
  it.each([
    ['8000', '8000'],
    ['8000,5', '8000.5'],
    ['8000.50', '8000.50'],
    ['8.000', '8000'],
    ['12.500,50', '12500.50'],
    ['$ 8.000', '8000'],
    [' 900 ', '900'],
  ])('%s → %s', (texto, esperado) => {
    expect(normalizarPrecio(texto)).toBe(esperado)
  })

  it.each(['', 'abc', '8,000,00', '1.2.3', '-500', '8000,'])('rechaza "%s"', (texto) => {
    expect(normalizarPrecio(texto)).toBeNull()
  })
})

describe('precioParaEditar', () => {
  it('sin decimales si es entero, con coma si no', () => {
    expect(precioParaEditar(8000)).toBe('8000')
    expect(precioParaEditar(8500.5)).toBe('8500,50')
  })
})
