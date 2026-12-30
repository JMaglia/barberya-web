import type { FranjaFormulario, SemanaFormulario } from './horarios'

// Lo que la semana de Mis horarios muestra solo en compu, sin React. Validar y guardar sigue en horarios.ts.

/** Horas de la barra. Lo que queda afuera se recorta en el dibujo, no en los datos. */
export const HORA_DESDE = 8
export const HORA_HASTA = 22

/** Marcas de la escala: 8, 10, 12 … 22. */
export const MARCAS = Array.from({ length: (HORA_HASTA - HORA_DESDE) / 2 + 1 }, (_, i) => HORA_DESDE + i * 2)

/** Dónde cae una hora en la barra, de 0 a 100. */
export const posicionHora = (hora: number) => ((hora - HORA_DESDE) / (HORA_HASTA - HORA_DESDE)) * 100

const HORA = /^\d{2}:\d{2}$/
const minutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5))

/** Con las dos horas cargadas y el fin después del inicio. Mientras se edita puede no serlo. */
const esCompleta = (f: FranjaFormulario) =>
  HORA.test(f.horaInicio) && HORA.test(f.horaFin) && minutos(f.horaInicio) < minutos(f.horaFin)

/** Tramo dorado de una franja en la barra, en porcentajes. null si no hay nada para dibujar. */
export function tramoFranja(franja: FranjaFormulario) {
  if (!esCompleta(franja)) return null
  const limitar = (n: number) => Math.min(100, Math.max(0, n))
  const izquierda = limitar(posicionHora(minutos(franja.horaInicio) / 60))
  const ancho = limitar(posicionHora(minutos(franja.horaFin) / 60)) - izquierda
  return ancho > 0 ? { izquierda, ancho } : null
}

/** Posición del lunes en `dias` (DIAS_SEMANA empieza el lunes). */
const LUNES = 0

/** Días que cambia "Copiar lunes": los demás que están abiertos. Vacío si el lunes está cerrado. */
export function diasParaCopiarLunes(semana: SemanaFormulario) {
  const lunes = semana.dias[LUNES]
  if (!lunes.abierto || lunes.franjas.length === 0) return []
  return semana.dias.flatMap((dia, i) => (i !== LUNES && dia.abierto ? [i] : []))
}

export const franjasDelLunes = (semana: SemanaFormulario) =>
  semana.dias[LUNES].franjas.map(({ horaInicio, horaFin }) => ({ horaInicio, horaFin }))

/** Días abiertos, minutos por semana y la primera y última hora. Las franjas a medio cargar no cuentan. */
export function resumenSemana(semana: SemanaFormulario) {
  const porDia = semana.dias.map((dia) => (dia.abierto ? dia.franjas.filter(esCompleta) : []))
  const franjas = porDia.flat()
  return {
    diasAbiertos: porDia.filter((delDia) => delDia.length > 0).length,
    minutos: franjas.reduce((total, f) => total + minutos(f.horaFin) - minutos(f.horaInicio), 0),
    desde: franjas.map((f) => f.horaInicio).sort()[0] ?? null,
    hasta:
      franjas
        .map((f) => f.horaFin)
        .sort()
        .at(-1) ?? null,
  }
}

/** "48 h", "42 h 30 min". */
export function textoHoras(total: number) {
  const resto = total % 60
  return `${Math.floor(total / 60)} h${resto ? ` ${resto} min` : ''}`
}
