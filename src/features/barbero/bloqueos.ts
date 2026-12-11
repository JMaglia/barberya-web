import type { BloqueoResponse, CrearBloqueoRequest } from '../../api/types'
import { capitalizar } from './horarios'
import { instanteEnZona, partesEnZona, sumarDias, type PartesFecha } from './fechasEnZona'

/** Reglas de BloqueoService del backend. */
export const BLOQUEO_DURACION_MAX_DIAS = 90
export const BLOQUEO_ANTICIPACION_MAX_DIAS = 365
export const BLOQUEO_MOTIVO_MAX = 120
/** Rango máximo del GET /bloqueos. */
const RANGO_CONSULTA_DIAS = 92

export const MS_POR_DIA = 24 * 60 * 60 * 1000

/**
 * Formulario de bloqueo. Con `diaCompleto`, inicio y fin son fechas "YYYY-MM-DD" (fin inclusive); si no, valores de
 * `datetime-local` ("YYYY-MM-DDTHH:mm"). Siempre en la zona de la barbería.
 */
export type FormularioBloqueo = { diaCompleto: boolean; inicio: string; fin: string; motivo: string }

const FECHA = /^\d{4}-\d{2}-\d{2}$/
const FECHA_HORA = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/

/**
 * Instantes con offset del bloqueo, o null si falta alguna fecha. Día completo: de las 00:00 del primer día a las
 * 00:00 del día siguiente al último (el "24:00" que pide el backend).
 */
export function instantesBloqueo(
  { diaCompleto, inicio, fin }: Pick<FormularioBloqueo, 'diaCompleto' | 'inicio' | 'fin'>,
  zona: string,
) {
  if (diaCompleto) {
    if (!FECHA.test(inicio) || !FECHA.test(fin)) return null
    return {
      inicio: instanteEnZona(inicio, '00:00', zona),
      fin: instanteEnZona(sumarDias(fin, 1), '00:00', zona),
    }
  }
  const i = FECHA_HORA.exec(inicio)
  const f = FECHA_HORA.exec(fin)
  if (!i || !f) return null
  return { inicio: instanteEnZona(i[1], i[2], zona), fin: instanteEnZona(f[1], f[2], zona) }
}

/** Body del POST. Se llama con el formulario ya validado (las fechas están completas). */
export function pedidoBloqueo(datos: FormularioBloqueo, zona: string): CrearBloqueoRequest {
  const instantes = instantesBloqueo(datos, zona)
  if (!instantes) throw new Error('Formulario de bloqueo incompleto')
  const motivo = datos.motivo.trim()
  return motivo ? { ...instantes, motivo } : instantes
}

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** "lun 15 dic". */
export const textoFecha = (p: Pick<PartesFecha, 'diaSemana' | 'dia' | 'mes'>) =>
  `${DIAS[p.diaSemana]} ${p.dia} ${MESES[p.mes - 1]}`

/** Día, mes y día de la semana de una fecha "YYYY-MM-DD" (sin zona: es una fecha local). */
export function partesDeFecha(fecha: string) {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return { dia, mes, diaSemana: new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay() }
}

/**
 * Cómo se lee un bloqueo, en la zona de la barbería:
 * "Lun 15 dic, todo el día", "Lun 15 dic al mié 17 dic", "Lun 15 dic, 14:00 a 18:00" o
 * "Lun 15 dic 14:00 al mar 16 dic 10:00".
 */
export function textoBloqueo(bloqueo: Pick<BloqueoResponse, 'inicio' | 'fin'>, zona: string) {
  const inicio = partesEnZona(bloqueo.inicio, zona)
  const fin = partesEnZona(bloqueo.fin, zona)
  if (inicio.hora === '00:00' && fin.hora === '00:00') {
    const ultimo = sumarDias(fin.fecha, -1)
    if (ultimo === inicio.fecha) return `${capitalizar(textoFecha(inicio))}, todo el día`
    return `${capitalizar(textoFecha(inicio))} al ${textoFecha(partesDeFecha(ultimo))}`
  }
  if (inicio.fecha === fin.fecha) {
    return `${capitalizar(textoFecha(inicio))}, ${inicio.hora} a ${fin.hora}`
  }
  return `${capitalizar(textoFecha(inicio))} ${inicio.hora} al ${textoFecha(fin)} ${fin.hora}`
}

/** Rango del listado: de ahora a 92 días (el máximo del backend). Incluye los que ya empezaron y siguen. */
export function rangoProximos(ahora: Date) {
  return {
    desde: ahora.toISOString(),
    hasta: new Date(ahora.getTime() + RANGO_CONSULTA_DIAS * MS_POR_DIA).toISOString(),
  }
}
