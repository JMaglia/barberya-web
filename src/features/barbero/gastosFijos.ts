import type { ActualizarGastoFijoRequest, GastoFijoDelMes } from '../../api/types'
import type { GastoFijoValidado } from './esquemas'

// Lógica de los gastos fijos, sin React.

export const RUTA_GASTOS_FIJOS = '/panel/gastos?tipo=fijos'
export const RUTA_NUEVO_GASTO_FIJO = '/panel/gastos/nuevo?tipo=fijo'

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

/** "Diciembre 2026". */
export const textoMes = (anio: number, mes: number) =>
  `${MESES[mes - 1].charAt(0).toUpperCase()}${MESES[mes - 1].slice(1)} ${anio}`

/** "Vence el día 10". */
export const textoVencimiento = (dia: number) => `Vence el día ${dia}`

/** Fecha que propone el pago: el día del fijo en el mes que se paga ("YYYY-MM-DD"; el día va de 1 a 28). */
export const fechaPagoPorDefecto = (anio: number, mes: number, dia: number) =>
  `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`

/** Lo que cambió respecto del fijo guardado (el PATCH es parcial). */
export function cambiosGastoFijo(
  datos: GastoFijoValidado,
  fijo: Pick<GastoFijoDelMes, 'concepto' | 'monto' | 'diaDelMes'>,
): ActualizarGastoFijoRequest {
  const pedido: ActualizarGastoFijoRequest = {}
  if (datos.concepto !== fijo.concepto) pedido.concepto = datos.concepto
  if (datos.monto !== fijo.monto) pedido.monto = datos.monto
  if (datos.diaDelMes !== fijo.diaDelMes) pedido.diaDelMes = datos.diaDelMes
  return pedido
}
