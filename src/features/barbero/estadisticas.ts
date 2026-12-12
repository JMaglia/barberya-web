import type { DiaAgenda, EstadisticasMesResponse, GastoResponse } from '../../api/types'
import { sumarDias } from '../../lib/fechasEnZona'

// Lógica de las estadísticas del barbero, sin React. Lo que no viene en /estadisticas/mes sale de la agenda del mes:
// cada cobro se crea al completar un turno y vale su precio, y la facturación lo cuenta en el día de inicio del turno.

/** Un mes del calendario (`mes` de 1 a 12). */
export type Mes = { anio: number; mes: number }

const dos = (n: number) => String(n).padStart(2, '0')

/** "2026-10": el valor del mes en la URL y en el selector. */
export const claveMes = ({ anio, mes }: Mes) => `${anio}-${dos(mes)}`

/** Suma (o resta) meses. */
export function sumarMeses({ anio, mes }: Mes, meses: number): Mes {
  const total = anio * 12 + (mes - 1) + meses
  return { anio: Math.floor(total / 12), mes: (total % 12) + 1 }
}

/** Cuántos meses se pueden elegir: el actual y los 11 anteriores. */
export const MESES_ELEGIBLES = 12

/** El mes actual y los anteriores, del más nuevo al más viejo. */
export function mesesSeleccionables(actual: Mes): Mes[] {
  return Array.from({ length: MESES_ELEGIBLES }, (_, i) => sumarMeses(actual, -i))
}

/** El mes de la URL si es uno de los elegibles; si no (o si no hay), null. */
export function mesDesdeUrl(valor: string | null, elegibles: Mes[]): Mes | null {
  return elegibles.find((m) => claveMes(m) === valor) ?? null
}

/** Primer y último día del mes ("YYYY-MM-DD", inclusive): el rango de la agenda y de los gastos. */
export function rangoDelMes(m: Mes) {
  const desde = `${claveMes(m)}-01`
  const hasta = sumarDias(`${claveMes(sumarMeses(m, 1))}-01`, -1)
  return { desde, hasta }
}

export type Tono = 'mejora' | 'empeora' | 'igual'

export type Variacion = {
  /** Redondeado a entero, con signo. */
  porcentaje: number
  /** "+12%", "−8%" (signo menos tipográfico) o "0%". */
  texto: string
  tono: Tono
}

/**
 * Variación porcentual contra el mes anterior. Con `menosEsMejor` (gastos, cancelados), subir empeora. null si el
 * mes anterior es 0: no hay contra qué comparar.
 */
export function variacion(actual: number, anterior: number, menosEsMejor = false): Variacion | null {
  if (anterior === 0) return null
  const porcentaje = Math.round(((actual - anterior) / Math.abs(anterior)) * 100)
  if (porcentaje === 0) return { porcentaje: 0, texto: '0%', tono: 'igual' }
  const sube = porcentaje > 0
  return {
    porcentaje,
    texto: sube ? `+${porcentaje}%` : `−${Math.abs(porcentaje)}%`,
    tono: sube !== menosEsMejor ? 'mejora' : 'empeora',
  }
}

export type IngresoDia = { fecha: string; dia: number; monto: number }

/** Lo cobrado cada día del mes: la suma de los precios de los turnos completados. */
export function ingresosPorDia(dias: DiaAgenda[]): IngresoDia[] {
  return dias.map(({ fecha, turnos }) => ({
    fecha,
    dia: Number(fecha.slice(8, 10)),
    monto: turnos.filter((t) => t.estado === 'COMPLETADO').reduce((suma, t) => suma + t.precio, 0),
  }))
}

/** El día con más ingresos (el primero si empatan). null si no entró nada. */
export function mejorDia(ingresos: IngresoDia[]): IngresoDia | null {
  let mejor: IngresoDia | null = null
  for (const ingreso of ingresos) {
    if (ingreso.monto > 0 && (mejor === null || ingreso.monto > mejor.monto)) mejor = ingreso
  }
  return mejor
}

export type Cantidad = { nombre: string; cantidad: number }

/** Servicios de los turnos completados, del más pedido al menos (empates por nombre). */
export function serviciosMasPedidos(dias: DiaAgenda[]): Cantidad[] {
  const cuenta = new Map<string, number>()
  for (const { turnos } of dias) {
    for (const turno of turnos) {
      if (turno.estado !== 'COMPLETADO') continue
      cuenta.set(turno.servicio.nombre, (cuenta.get(turno.servicio.nombre) ?? 0) + 1)
    }
  }
  return [...cuenta]
    .map(([nombre, cantidad]) => ({ nombre, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre, 'es'))
}

/** Día del mes en que se completó el corte número `n` (los turnos por inicio). null si no se llegó. */
export function diaDelCorte(dias: DiaAgenda[], n: number): number | null {
  if (n <= 0) return null
  let cortes = 0
  for (const { fecha, turnos } of [...dias].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
    cortes += turnos.filter((t) => t.estado === 'COMPLETADO').length
    if (cortes >= n) return Number(fecha.slice(8, 10))
  }
  return null
}

export type Cobertura = { cortes: number; dia: number }

/**
 * Para "Cubriste tus gastos fijos con N cortes. Desde el día X…": solo si hay fijos, hay ticket promedio y los cortes
 * del mes ya alcanzan. null si todavía no se cubrieron.
 */
export function coberturaFijos(estadisticas: EstadisticasMesResponse, dias: DiaAgenda[]): Cobertura | null {
  const { cortesParaCubrir, cortesRealizados } = estadisticas.coberturaFijos
  if (estadisticas.gastos.fijos.total <= 0 || cortesParaCubrir === null || cortesParaCubrir <= 0) return null
  if (cortesRealizados < cortesParaCubrir) return null
  const dia = diaDelCorte(dias, cortesParaCubrir)
  return dia === null ? null : { cortes: cortesParaCubrir, dia }
}

export type TotalCategoria = { nombre: string; total: number }

/** Gastos variables (sin los fijos pagados) sumados por categoría, del mayor al menor. */
export function variablesPorCategoria(gastos: GastoResponse[]): TotalCategoria[] {
  const totales = new Map<string, number>()
  for (const gasto of gastos) {
    if (gasto.esFijo) continue
    const nombre = gasto.categoria?.nombre ?? 'Sin categoría'
    totales.set(nombre, (totales.get(nombre) ?? 0) + gasto.monto)
  }
  return [...totales]
    .map(([nombre, total]) => ({ nombre, total }))
    .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, 'es'))
}

/** Un mes sin nada que mostrar (EV4): sin cortes, cobros, gastos, cancelados ni ausentes. */
export function sinDatos(e: EstadisticasMesResponse) {
  return (
    e.facturacion === 0 &&
    e.cortes === 0 &&
    e.gastos.total === 0 &&
    e.cancelados === 0 &&
    e.noVinieron === 0
  )
}

/** Los 7 días de lunes a domingo (el backend los manda con 0 = domingo). */
export function semanaDeLunes<T extends { diaSemana: number }>(dias: T[]): T[] {
  return [...dias].sort((a, b) => ((a.diaSemana + 6) % 7) - ((b.diaSemana + 6) % 7))
}
