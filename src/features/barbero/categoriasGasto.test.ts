import { Package, ShoppingBag, Tag } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { categoriaDeFijo, iconoCategoria } from './categoriasGasto'

describe('categoriaDeFijo', () => {
  it.each([
    ['Alquiler', 'Alquiler'],
    ['alquiler del local', 'Alquiler'],
    ['Luz', 'Luz'],
    ['Agua', 'Agua'],
    ['Internet Fibertel', 'Internet'],
    ['SUELDO Juan', 'Sueldos'],
    ['Seguro', 'Otro'],
    ['Paraguas', 'Otro'],
    ['', 'Otro'],
  ])('%s → %s', (concepto, categoria) => expect(categoriaDeFijo(concepto)).toBe(categoria))
})

describe('iconoCategoria', () => {
  it('no distingue mayúsculas ni tildes; las que no conoce llevan el de "Otro"', () => {
    expect(iconoCategoria('INSÚMOS')).toBe(Package)
    expect(iconoCategoria('Productos para vender')).toBe(ShoppingBag)
    expect(iconoCategoria('Café')).toBe(Tag)
    expect(iconoCategoria('Otros')).toBe(Tag)
  })
})
