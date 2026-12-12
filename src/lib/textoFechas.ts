import type { PartesFecha } from './fechasEnZona'
import { capitalizar } from './texto'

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

const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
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

/** "Jueves 23 de octubre", de una fecha local "YYYY-MM-DD". */
export function textoFechaLarga(fecha: string) {
  const { dia, mes, diaSemana } = partesDeFecha(fecha)
  return `${capitalizar(DIAS_LARGOS[diaSemana])} ${dia} de ${MESES_LARGOS[mes - 1]}`
}

/** "Octubre" (mes de 1 a 12). */
export const nombreMes = (mes: number) => capitalizar(MESES_LARGOS[mes - 1])

/** "Lun" … "Dom" (0 = domingo). */
export const diaSemanaCorto = (diaSemana: number) => capitalizar(DIAS[diaSemana])
