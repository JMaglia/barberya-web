import { formatoPrecio } from '../../lib/formatoPrecio'

// Geometría y textos de los gráficos SVG de las estadísticas, sin React.

export type Punto = { x: number; y: number }

/** Lienzo del gráfico de línea, en unidades del viewBox (el SVG se estira al ancho). */
export const LIENZO_LINEA = { ancho: 100, alto: 40, margen: 2 }

/**
 * Puntos de una línea sobre el lienzo: x reparte los valores de punta a punta; y va de abajo (0) a arriba (el
 * máximo), con `margen` arriba y abajo. Sin valores mayores a 0, la línea queda en la base. `d` es el path SVG.
 */
export function puntosLinea(valores: number[], lienzo = LIENZO_LINEA): { puntos: Punto[]; d: string } {
  const { ancho, alto, margen } = lienzo
  const maximo = Math.max(0, ...valores)
  const util = alto - 2 * margen
  const puntos = valores.map((valor, i) => ({
    x: valores.length === 1 ? ancho / 2 : (i * ancho) / (valores.length - 1),
    y: margen + util - (maximo > 0 ? (valor / maximo) * util : 0),
  }))
  const redondear = (n: number) => Math.round(n * 100) / 100
  const d = puntos.map((p, i) => `${i === 0 ? 'M' : 'L'}${redondear(p.x)} ${redondear(p.y)}`).join(' ')
  return { puntos, d }
}

/** Cada valor sobre el máximo (0 a 1), para el largo de las barras. Todo 0 si no hay valores mayores a 0. */
export function proporciones(valores: number[]): number[] {
  const maximo = Math.max(0, ...valores)
  return valores.map((valor) => (maximo > 0 ? valor / maximo : 0))
}

/** Posición del mayor valor (el primero si empatan). null si ninguno es mayor a 0. */
export function indiceMayor(valores: number[]): number | null {
  let mayor: number | null = null
  for (let i = 0; i < valores.length; i++) {
    if (valores[i] > 0 && (mayor === null || valores[i] > valores[mayor])) mayor = i
  }
  return mayor
}

/** aria-label de la evolución de ingresos: total del mes y mejor día. */
export function ariaIngresos(ingresos: { dia: number; monto: number }[]) {
  const total = ingresos.reduce((suma, i) => suma + i.monto, 0)
  const mayor = indiceMayor(ingresos.map((i) => i.monto))
  if (mayor === null) return 'Ingresos por día: todavía no entró nada este mes'
  const mejor = ingresos[mayor]
  return `Ingresos por día: ${formatoPrecio(total)} en el mes; el mejor día fue el ${mejor.dia}, con ${formatoPrecio(mejor.monto)}`
}

/** aria-label de un gráfico de barras: "Título: Corte 12, Barba 5". */
export function ariaBarras(titulo: string, items: { etiqueta: string; valor: number }[]) {
  if (items.length === 0) return `${titulo}: sin datos`
  return `${titulo}: ${items.map((item) => `${item.etiqueta} ${item.valor}`).join(', ')}`
}
