import type { CodigoPlan, FuncionPlan, PlanResponse, SuscripcionResponse } from '../../api/types'
import { partesDeFecha, textoFecha, textoFechaLarga } from '../../lib/textoFechas'

export const RUTA_PLAN = '/panel/plan'
export const RUTA_ELEGIR_PLAN = '/panel/plan/elegir'

/** Elegir plan con uno ya marcado (los botones de Mi plan). */
export const rutaElegirPlan = (codigo: CodigoPlan) => `${RUTA_ELEGIR_PLAN}?plan=${codigo}`

/** El plan de la URL (`?plan=`); null si no viene o no se conoce. */
export function leerPlan(texto: string | null): CodigoPlan | null {
  return texto === 'BASICO' || texto === 'PRO' ? texto : null
}

/** Lo que dura la prueba gratis (lo define el backend en SuscripcionService). */
export const DIAS_PRUEBA = 14

/** Desde cuántos días de prueba restantes Inicio muestra el aviso. */
export const DIAS_AVISO_PRUEBA = 3

const NOMBRES_PLAN: Record<CodigoPlan, string> = { BASICO: 'Básico', PRO: 'Pro' }

const FRASES_PLAN: Record<CodigoPlan, string> = {
  BASICO: 'Para tomar reservas y ordenar tu agenda.',
  PRO: 'Todo lo del Básico, más las cuentas de tu barbería.',
}

/** Para quién es cada plan, en una frase. undefined si el front no conoce el código. */
export const frasePlan = (codigo: CodigoPlan): string | undefined => FRASES_PLAN[codigo]

/** Texto de cada función que puede incluir un plan. */
const TEXTOS_FUNCION: Record<FuncionPlan, string> = {
  RESERVAS_ONLINE: 'Reservas online',
  AGENDA: 'Agenda',
  TURNOS: 'Gestión de turnos',
  CLIENTES: 'Fichas de clientes',
  GASTOS: 'Gastos fijos y variables',
  PROVEEDORES: 'Proveedores',
  CATEGORIAS_GASTO: 'Categorías de gastos',
  ESTADISTICAS_MES: 'Estadísticas del mes',
}

/** Nombre del plan según su código. Sin código (o con uno que el front no conoce), el que manda el backend. */
export function nombrePlan(suscripcion: Pick<SuscripcionResponse, 'plan' | 'codigoPlan'>) {
  return (suscripcion.codigoPlan && NOMBRES_PLAN[suscripcion.codigoPlan]) ?? suscripcion.plan
}

/** Lo que incluye un plan, en español. Saltea los códigos que el front todavía no conoce. */
export function textosFunciones(funciones: readonly FuncionPlan[]) {
  return funciones.map((funcion) => TEXTOS_FUNCION[funcion]).filter(Boolean)
}

/** Lo que traen los otros planes y este no, para mostrarlo en gris al comparar. */
export function funcionesQueFaltan(plan: PlanResponse, planes: readonly PlanResponse[]) {
  const todas = new Set(planes.flatMap((otro) => otro.funciones))
  return [...todas].filter((funcion) => !plan.funciones.includes(funcion))
}

/** Pro (el recomendado) primero; el resto, en el orden del backend. */
export function ordenarPlanes(planes: readonly PlanResponse[]) {
  return [...planes].sort((a, b) => Number(b.codigo === 'PRO') - Number(a.codigo === 'PRO'))
}

/** El plan que arranca elegido en Elegir plan: el actual; Pro en la prueba o si no se sabe cuál tiene. */
export function planInicial(
  suscripcion: Pick<SuscripcionResponse, 'estado' | 'codigoPlan'> | undefined,
): CodigoPlan {
  if (!suscripcion?.codigoPlan || suscripcion.estado === 'PRUEBA') return 'PRO'
  return suscripcion.codigoPlan
}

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

function textoQuedan(dias: number) {
  if (dias <= 0) return 'Último día'
  return dias === 1 ? 'Queda 1 día' : `Quedan ${dias} días`
}

/** Estado del plan en dos líneas cortas, para el menú del panel. */
export function resumenPlan(
  suscripcion: Pick<SuscripcionResponse, 'plan' | 'codigoPlan' | 'estado' | 'fechaFin' | 'diasRestantes'>,
) {
  const nombre = nombrePlan(suscripcion)
  if (suscripcion.estado === 'PRUEBA')
    return { titulo: `Prueba gratis · plan ${nombre}`, detalle: textoQuedan(suscripcion.diasRestantes) }
  const titulo = `Plan ${nombre}`
  if (estaVencida(suscripcion)) return { titulo, detalle: 'Vencido' }
  if (!suscripcion.fechaFin) return { titulo, detalle: 'Activo' }
  return { titulo, detalle: `Activo · vence el ${textoFecha(partesDeFecha(suscripcion.fechaFin))}` }
}

/** Aviso de Inicio: en prueba y con pocos días. */
export function mostrarAvisoPrueba(suscripcion: Pick<SuscripcionResponse, 'estado' | 'diasRestantes'>) {
  return suscripcion.estado === 'PRUEBA' && suscripcion.diasRestantes <= DIAS_AVISO_PRUEBA
}
