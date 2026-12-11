import type { PartesFecha } from './fechasEnZona'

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
