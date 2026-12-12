import { describe, expect, it } from 'vitest'
import { ariaBarras, ariaIngresos, indiceMayor, proporciones, puntosLinea } from './graficos'

const lienzo = { ancho: 100, alto: 40, margen: 2 }

describe('puntosLinea', () => {
  it('reparte x de punta a punta y pone el máximo arriba y el 0 en la base', () => {
    const { puntos, d } = puntosLinea([0, 10, 5], lienzo)
    expect(puntos).toEqual([
      { x: 0, y: 38 },
      { x: 50, y: 2 },
      { x: 100, y: 20 },
    ])
    expect(d).toBe('M0 38 L50 2 L100 20')
  })

  it('sin ingresos la línea queda en la base', () => {
    expect(puntosLinea([0, 0], lienzo).puntos.map((p) => p.y)).toEqual([38, 38])
  })

  it('un solo valor va al medio', () => {
    expect(puntosLinea([7], lienzo).puntos).toEqual([{ x: 50, y: 2 }])
  })

  it('redondea el path a 2 decimales', () => {
    expect(puntosLinea([1, 1, 1, 1], lienzo).d).toBe('M0 2 L33.33 2 L66.67 2 L100 2')
  })
})

describe('barras', () => {
  it('proporciones sobre el máximo', () => {
    expect(proporciones([2, 4, 0])).toEqual([0.5, 1, 0])
    expect(proporciones([0, 0])).toEqual([0, 0])
  })

  it('índice del mayor: el primero si empatan; null si son todos 0', () => {
    expect(indiceMayor([1, 4, 4])).toBe(1)
    expect(indiceMayor([0, 0])).toBeNull()
    expect(indiceMayor([])).toBeNull()
  })
})

describe('aria-label', () => {
  it('ingresos: total y mejor día', () => {
    expect(
      ariaIngresos([
        { dia: 1, monto: 1000 },
        { dia: 2, monto: 3000 },
      ]),
    ).toMatch(/^Ingresos por día: \$\s4\.000 en el mes; el mejor día fue el 2, con \$\s3\.000$/)
    expect(ariaIngresos([{ dia: 1, monto: 0 }])).toBe('Ingresos por día: todavía no entró nada este mes')
  })

  it('barras: cada etiqueta con su valor', () => {
    expect(
      ariaBarras('Servicios', [
        { etiqueta: 'Corte', valor: 3 },
        { etiqueta: 'Barba', valor: 1 },
      ]),
    ).toBe('Servicios: Corte 3, Barba 1')
    expect(ariaBarras('Servicios', [])).toBe('Servicios: sin datos')
  })
})
