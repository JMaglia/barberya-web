// Lógica de las pantallas de Clientes (B6, B8 y B9), sin React. Las fechas se leen en la zona de la barbería.
import type { TurnoHistorialResponse } from '../../api/types'
import { partesEnZona } from '../../lib/fechasEnZona'

const MESES_LARGOS = [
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

const MS_POR_DIA = 86_400_000

/** Días de calendario de `desde` a `hasta` ("YYYY-MM-DD"). */
function diasEntre(desde: string, hasta: string) {
  return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / MS_POR_DIA)
}

/** "hoy", "ayer", "hace 13 días", "hace 2 meses", "hace 1 año". Cuenta días de calendario en la zona. */
export function textoHace(instante: string, ahora: Date, zona: string) {
  const dias = diasEntre(partesEnZona(instante, zona).fecha, partesEnZona(ahora, zona).fecha)
  if (dias <= 0) return 'hoy'
  if (dias === 1) return 'ayer'
  if (dias < 60) return `hace ${dias} días`
  if (dias < 365) return `hace ${Math.floor(dias / 30)} meses`
  const anios = Math.floor(dias / 365)
  return anios === 1 ? 'hace 1 año' : `hace ${anios} años`
}

/** "1 visita", "10 visitas". */
export const textoCantidadVisitas = (cantidad: number) =>
  cantidad === 1 ? '1 visita' : `${cantidad} visitas`

/** Detalle de una fila de la lista: "10 visitas · hace 13 días", o "Sin visitas todavía". */
export function textoVisitas(cantidad: number, ultimaVisita: string | null, ahora: Date, zona: string) {
  if (cantidad === 0 || !ultimaVisita) return 'Sin visitas todavía'
  return `${textoCantidadVisitas(cantidad)} · ${textoHace(ultimaVisita, ahora, zona)}`
}

/** "desde octubre 2025" (alta de la ficha). */
export function textoDesde(creadoEn: string, zona: string) {
  const p = partesEnZona(creadoEn, zona)
  return `desde ${MESES_LARGOS[p.mes - 1]} ${p.anio}`
}

/** El turno confirmado que todavía no empezó más cercano, o null. */
export function proximoTurno(turnos: TurnoHistorialResponse[], ahora: Date) {
  let proximo: TurnoHistorialResponse | null = null
  for (const turno of turnos) {
    const inicio = Date.parse(turno.inicio)
    if (turno.estado !== 'CONFIRMADO' || inicio <= ahora.getTime()) continue
    if (!proximo || inicio < Date.parse(proximo.inicio)) proximo = turno
  }
  return proximo
}

/** Los últimos `cantidad` turnos completados (el historial ya viene del más nuevo al más viejo). */
export function ultimosCortes(turnos: TurnoHistorialResponse[], cantidad = 3) {
  return turnos.filter((turno) => turno.estado === 'COMPLETADO').slice(0, cantidad)
}

/** El historial agrupado por año (en la zona), respetando el orden en que viene. */
export function agruparPorAnio(turnos: TurnoHistorialResponse[], zona: string) {
  const grupos: { anio: number; turnos: TurnoHistorialResponse[] }[] = []
  for (const turno of turnos) {
    const anio = partesEnZona(turno.inicio, zona).anio
    const ultimo = grupos.at(-1)
    if (ultimo?.anio === anio) ultimo.turnos.push(turno)
    else grupos.push({ anio, turnos: [turno] })
  }
  return grupos
}

/** Primer nombre, para el saludo de WhatsApp. */
export const primerNombre = (nombre: string) => nombre.trim().split(/\s+/)[0]

/** Mensaje con el que se abre WhatsApp desde la ficha. */
export const mensajeWhatsAppCliente = (nombre: string, nombreBarberia: string) =>
  `Hola ${primerNombre(nombre)}, te escribo de ${nombreBarberia}.`

/** El id de la ruta (`:id`) como número, o null si no es un id válido. */
export function idDeRuta(valor: string | undefined | null) {
  if (!valor || !/^\d+$/.test(valor)) return null
  const id = Number(valor)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}
