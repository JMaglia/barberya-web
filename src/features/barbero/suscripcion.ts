import type { SuscripcionResponse } from '../../api/types'
import { textoFechaLarga } from '../../lib/textoFechas'

export const RUTA_PLAN = '/panel/plan'
export const RUTA_ELEGIR_PLAN = '/panel/plan/elegir'

/** Desde cuántos días de prueba restantes Inicio muestra el aviso. */
export const DIAS_AVISO_PRUEBA = 7

/** Lo que pasa con las reservas mientras está vencida: el backend corta disponibilidad y reservas por el link. */
export const TEXTO_CLIENTES_VENCIDA =
  'Mientras tanto, tus clientes no pueden reservar online. Tu página sigue visible.'

/** Vencida o cancelada: el backend corta el panel con 402 SUSCRIPCION_VENCIDA. */
export function estaVencida(suscripcion: Pick<SuscripcionResponse, 'estado'>) {
  return suscripcion.estado === 'VENCIDA' || suscripcion.estado === 'CANCELADA'
}

/** "Te quedan N días de prueba"; el último día (0) es "Hoy es el último día de tu prueba". */
export function textoDiasPrueba(dias: number) {
  if (dias <= 0) return 'Hoy es el último día de tu prueba'
  if (dias === 1) return 'Te queda 1 día de prueba'
  return `Te quedan ${dias} días de prueba`
}

/**
 * Fin de la prueba, vencimiento o fecha en que venció. `fechaFin` ya es una fecha de la zona de la barbería, así que
 * no se convierte. null si no hay fecha (una ACTIVA sin fin).
 */
export function textoFechaFin(suscripcion: Pick<SuscripcionResponse, 'estado' | 'fechaFin'>) {
  if (!suscripcion.fechaFin) return null
  // "jueves 16 de diciembre": va en medio de la oración.
  const larga = textoFechaLarga(suscripcion.fechaFin)
  const fecha = larga.charAt(0).toLowerCase() + larga.slice(1)
  if (suscripcion.estado === 'PRUEBA') return `Tu prueba termina el ${fecha}`
  if (suscripcion.estado === 'ACTIVA') return `Tu plan vence el ${fecha}`
  return `Venció el ${fecha}`
}

/** Aviso de Inicio: en prueba y con pocos días. */
export function mostrarAvisoPrueba(suscripcion: Pick<SuscripcionResponse, 'estado' | 'diasRestantes'>) {
  return suscripcion.estado === 'PRUEBA' && suscripcion.diasRestantes <= DIAS_AVISO_PRUEBA
}
