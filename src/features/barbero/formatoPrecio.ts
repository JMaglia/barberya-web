const ARS_ENTERO = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})
const ARS_CON_CENTAVOS = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })

/** Precio en pesos: "$ 8.000" o, si tiene centavos, "$ 8.500,50". */
export function formatoPrecio(precio: number): string {
  return (Number.isInteger(precio) ? ARS_ENTERO : ARS_CON_CENTAVOS).format(precio)
}

/** Con punto de miles: "8.000", "12.500,50". */
const CON_MILES = /^\d{1,3}(\.\d{3})+(,\d+)?$/
/** Sin miles, con coma o punto decimal: "8000", "8000,5", "8000.50". */
const SIMPLE = /^\d+([.,]\d+)?$/

/**
 * Lo que escribió el barbero, normalizado con punto decimal y sin miles ("8.000,50" → "8000.50"). Acepta el "$" y
 * espacios. Un punto seguido de grupos de 3 cifras se toma como miles ("8.000" son ocho mil). null si no es un número.
 */
export function normalizarPrecio(texto: string): string | null {
  const limpio = texto.replace(/[\s$]/g, '')
  if (CON_MILES.test(limpio)) return limpio.replace(/\./g, '').replace(',', '.')
  if (SIMPLE.test(limpio)) return limpio.replace(',', '.')
  return null
}

/** Precio para el campo del formulario, sin miles y con coma: 8000 → "8000", 8500.5 → "8500,50". */
export function precioParaEditar(precio: number): string {
  return Number.isInteger(precio) ? String(precio) : precio.toFixed(2).replace('.', ',')
}
