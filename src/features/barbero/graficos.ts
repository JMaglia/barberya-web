import { formatoPrecio } from '../../lib/formatoPrecio'
import { nombreMes } from '../../lib/textoFechas'

// Geometría y textos de los gráficos SVG de las estadísticas, sin React.

export type Punto = { x: number; y: number }

/** Lienzo del gráfico de línea, en unidades del viewBox (el SVG se estira al ancho). */
export const LIENZO_LINEA = { ancho: 100, alto: 40, margen: 2 }

/**
 * Puntos de una línea sobre el lienzo: x reparte `largo` lugares de punta a punta (por defecto, uno por valor; con
 * más lugares que valores la línea termina antes, ej. en el día de hoy); y va de abajo (0) a arriba (el máximo), con
 * `margen` arriba y abajo. Sin valores mayores a 0, la línea queda en la base. `d` es el path SVG de la línea y
 * `area` el mismo path cerrado contra la base (para el relleno).
 */
export function puntosLinea(
  valores: number[],
  lienzo = LIENZO_LINEA,
  largo = valores.length,
): { puntos: Punto[]; d: string; area: string } {
  const { ancho, alto, margen } = lienzo
  const maximo = Math.max(0, ...valores)
  const util = alto - 2 * margen
  const base = margen + util
  const lugares = Math.max(largo, valores.length)
  const puntos = valores.map((valor, i) => ({
    x: lugares === 1 ? ancho / 2 : (i * ancho) / (lugares - 1),
    y: base - (maximo > 0 ? (valor / maximo) * util : 0),
  }))
  const redondear = (n: number) => Math.round(n * 100) / 100
  const d = puntos.map((p, i) => `${i === 0 ? 'M' : 'L'}${redondear(p.x)} ${redondear(p.y)}`).join(' ')
  const primero = puntos[0]
  const ultimo = puntos.at(-1)
  const area =
    primero && ultimo
      ? `${d} L${redondear(ultimo.x)} ${redondear(base)} L${redondear(primero.x)} ${redondear(base)} Z`
      : ''
  return { puntos, d, area }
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

/** Posiciones de todos los que empatan en el mayor valor. Vacío si ninguno es mayor a 0. */
export function indicesMayores(valores: number[]): number[] {
  const maximo = Math.max(0, ...valores)
  if (maximo === 0) return []
  return valores.flatMap((valor, i) => (valor === maximo ? [i] : []))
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

/** "$44.000 · 20 Oct": la etiqueta del mejor día en la evolución de ingresos, con los datos reales. */
export function textoMejorDia(ingreso: { fecha: string; dia: number; monto: number }) {
  const mes = nombreMes(Number(ingreso.fecha.slice(5, 7))).slice(0, 3)
  return `${formatoPrecio(ingreso.monto)} · ${ingreso.dia} ${mes}`
}
