import type { ActualizarGastoRequest, CrearGastoRequest, GastoResponse } from '../../api/types'
import { sumarDias } from '../../lib/fechasEnZona'
import { capitalizar } from '../../lib/texto'
import { partesDeFecha, textoFecha } from '../../lib/textoFechas'
import { semanaDe } from './agenda'
import type { GastoValidado } from './esquemas'

// Lógica de Mis gastos, sin React. Las fechas son "YYYY-MM-DD" locales de la barbería (el gasto no tiene hora).

export type Periodo = 'hoy' | 'semana' | 'mes'

export const PERIODOS: { valor: Periodo; texto: string }[] = [
  { valor: 'hoy', texto: 'Hoy' },
  { valor: 'semana', texto: 'Esta semana' },
  { valor: 'mes', texto: 'Este mes' },
]

/** El período de la URL (`?periodo=`); cualquier otra cosa es hoy. */
export function leerPeriodo(texto: string | null): Periodo {
  return texto === 'semana' || texto === 'mes' ? texto : 'hoy'
}

/** Días que pide cada período (inclusive): hoy, lunes a domingo, o del 1 al último día del mes. */
export function rangoPeriodo(periodo: Periodo, hoy: string): { desde: string; hasta: string } {
  if (periodo === 'semana') {
    const { desde, hasta } = semanaDe(hoy)
    return { desde, hasta }
  }
  if (periodo === 'mes') {
    const [anio, mes] = hoy.split('-').map(Number)
    const siguiente = mes === 12 ? `${anio + 1}-01-01` : `${anio}-${String(mes + 1).padStart(2, '0')}-01`
    return { desde: `${hoy.slice(0, 7)}-01`, hasta: sumarDias(siguiente, -1) }
  }
  return { desde: hoy, hasta: hoy }
}

/** Suma de los montos, redondeada a centavos (evita 0,30000000000000004). */
export function totalGastos(gastos: readonly GastoResponse[]) {
  return Math.round(gastos.reduce((total, gasto) => total + gasto.monto, 0) * 100) / 100
}

/** "15 dic". */
const diaYMes = (fecha: string) => textoFecha(partesDeFecha(fecha)).split(' ').slice(1).join(' ')

/** "Hoy, 15 dic", "Ayer, 14 dic" o "Sáb 13 dic" (la etiqueta lo pasa a mayúsculas). */
export function tituloDia(fecha: string, hoy: string) {
  if (fecha === hoy) return `Hoy, ${diaYMes(fecha)}`
  if (fecha === sumarDias(hoy, -1)) return `Ayer, ${diaYMes(fecha)}`
  return capitalizar(textoFecha(partesDeFecha(fecha)))
}

export type GrupoDia = { fecha: string; titulo: string; total: number; gastos: GastoResponse[] }

/** Gastos agrupados por día, en el orden en que vienen (el backend los manda más recientes primero). */
export function agruparPorDia(gastos: readonly GastoResponse[], hoy: string): GrupoDia[] {
  const grupos = new Map<string, GastoResponse[]>()
  for (const gasto of gastos) {
    const delDia = grupos.get(gasto.fecha)
    if (delDia) delDia.push(gasto)
    else grupos.set(gasto.fecha, [gasto])
  }
  return [...grupos].map(([fecha, delDia]) => ({
    fecha,
    titulo: tituloDia(fecha, hoy),
    total: totalGastos(delDia),
    gastos: delDia,
  }))
}

/** Bajada de "Gasto registrado": "Se sumó a los gastos de hoy." o "Se sumó a los gastos del lun 15 dic.". */
export function textoRegistrado(fecha: string, hoy: string) {
  return fecha === hoy
    ? 'Se sumó a los gastos de hoy.'
    : `Se sumó a los gastos del ${textoFecha(partesDeFecha(fecha))}.`
}

/** Fecha del detalle: "Lun 15 dic 2026". */
export const textoFechaGasto = (fecha: string) =>
  `${capitalizar(textoFecha(partesDeFecha(fecha)))} ${fecha.slice(0, 4)}`

export const RUTA_GASTOS = '/panel/gastos'
export const RUTA_NUEVO_GASTO = '/panel/gastos/nuevo'
export const RUTA_CATEGORIAS_GASTO = '/panel/configuracion/categorias-gasto'

/** Lo que cambió respecto del gasto guardado (el PATCH es parcial). Vaciar la cantidad o el proveedor los quita. */
export function cambiosGasto(datos: GastoValidado, gasto: GastoResponse): ActualizarGastoRequest {
  const pedido: ActualizarGastoRequest = {}
  if (datos.descripcion !== gasto.descripcion) pedido.descripcion = datos.descripcion
  if (datos.monto !== gasto.monto) pedido.monto = datos.monto
  if (datos.fecha !== gasto.fecha) pedido.fecha = datos.fecha
  if (datos.categoriaId !== gasto.categoria?.id) pedido.categoriaId = datos.categoriaId
  if (datos.cantidad === null) {
    if (gasto.cantidad !== null) pedido.quitarCantidad = true
  } else if (datos.cantidad !== gasto.cantidad) {
    pedido.cantidad = datos.cantidad
  }
  if (datos.proveedorId === null) {
    if (gasto.proveedor !== null) pedido.quitarProveedor = true
  } else if (datos.proveedorId !== gasto.proveedor?.id) {
    pedido.proveedorId = datos.proveedorId
  }
  return pedido
}

/** POST del alta: sin cantidad ni proveedor si los dejó vacíos. */
export function pedidoAltaGasto(datos: GastoValidado): CrearGastoRequest {
  const { cantidad, proveedorId, ...resto } = datos
  return {
    ...resto,
    ...(cantidad === null ? {} : { cantidad }),
    ...(proveedorId === null ? {} : { proveedorId }),
  }
}
