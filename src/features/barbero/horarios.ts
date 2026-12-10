import type { Path } from 'react-hook-form'
import type { z } from 'zod'
import type { FranjaHoraria } from '../../api/types'

/** Mismo tope que ValidadorHorarios.MAX_FRANJAS_POR_DIA del backend. */
export const MAX_FRANJAS_POR_DIA = 4

/** La semana como se muestra: de lunes a domingo. `diaSemana` es el de la API (0 = domingo). */
export const DIAS_SEMANA = [
  { diaSemana: 1, nombre: 'lunes', corto: 'lun' },
  { diaSemana: 2, nombre: 'martes', corto: 'mar' },
  { diaSemana: 3, nombre: 'miércoles', corto: 'mié' },
  { diaSemana: 4, nombre: 'jueves', corto: 'jue' },
  { diaSemana: 5, nombre: 'viernes', corto: 'vie' },
  { diaSemana: 6, nombre: 'sábado', corto: 'sáb' },
  { diaSemana: 0, nombre: 'domingo', corto: 'dom' },
] as const

/** Franja que se agrega al abrir un día cerrado. */
export const FRANJA_POR_DEFECTO = { horaInicio: '10:00', horaFin: '20:00' }

export type FranjaFormulario = { horaInicio: string; horaFin: string }
export type DiaFormulario = { diaSemana: number; abierto: boolean; franjas: FranjaFormulario[] }
/** `dias` en el orden de DIAS_SEMANA. Un día cerrado conserva sus franjas (por si lo vuelve a abrir), pero no se mandan. */
export type SemanaFormulario = { dias: DiaFormulario[] }

/** Dónde está, en el formulario, la franja i del body del PUT. */
export type UbicacionFranja = { dia: number; franja: number }

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/

export const capitalizar = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

const minutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5))

const nombreDia = (diaSemana: number) => DIAS_SEMANA.find((d) => d.diaSemana === diaSemana)?.nombre ?? ''

/** "09:00–13:00", como LocalTime.toString() en los mensajes del backend. */
const texto = (f: FranjaFormulario) => `${f.horaInicio}–${f.horaFin}`

/** Arma la semana del formulario con lo que devuelve la API. Un día sin franjas queda cerrado. */
export function semanaDesdeFranjas(franjas: FranjaHoraria[]): SemanaFormulario {
  return {
    dias: DIAS_SEMANA.map(({ diaSemana }) => {
      const delDia = franjas
        .filter((f) => f.diaSemana === diaSemana)
        .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio))
        .map(({ horaInicio, horaFin }) => ({ horaInicio, horaFin }))
      return { diaSemana, abierto: delDia.length > 0, franjas: delDia }
    }),
  }
}

/** Body del PUT (solo los días abiertos, de lunes a domingo) y, para cada posición, la franja del formulario. */
export function aplanarSemana(semana: SemanaFormulario) {
  const franjas: FranjaHoraria[] = []
  const ubicaciones: UbicacionFranja[] = []
  semana.dias.forEach((dia, d) => {
    if (!dia.abierto) return
    dia.franjas.forEach((f, k) => {
      franjas.push({ diaSemana: dia.diaSemana, horaInicio: f.horaInicio, horaFin: f.horaFin })
      ubicaciones.push({ dia: d, franja: k })
    })
  })
  return { franjas, ubicaciones }
}

export type ErrorUbicado = { ruta: Path<SemanaFormulario>; mensaje: string }

const CLAVE_LISTA = /^\[(\d+)\](?:\.(\w+))?$/

/**
 * Pasa los `errores` del PUT (claves `[i]` y `[i].campo`, con i = posición en el body) a rutas del formulario:
 * `[i]` y `[i].diaSemana` van a la franja; `[i].horaInicio` y `[i].horaFin`, a ese campo.
 */
export function ubicarErroresApi(errores: Record<string, string>, ubicaciones: UbicacionFranja[]) {
  const ubicados: ErrorUbicado[] = []
  const sinUbicar: string[] = []
  for (const [clave, mensaje] of Object.entries(errores)) {
    const partes = CLAVE_LISTA.exec(clave)
    const ubicacion = partes ? ubicaciones[Number(partes[1])] : undefined
    if (!partes || !ubicacion) {
      sinUbicar.push(mensaje)
      continue
    }
    const franja = `dias.${ubicacion.dia}.franjas.${ubicacion.franja}` as const
    const campo = partes[2]
    ubicados.push({
      ruta: campo === 'horaInicio' || campo === 'horaFin' ? `${franja}.${campo}` : franja,
      mensaje,
    })
  }
  return { ubicados, sinUbicar }
}

/**
 * Las reglas de ValidadorHorarios, con los mismos mensajes, solo en los días abiertos. A diferencia del backend,
 * no corta en el primer error: marca todas las franjas con problemas.
 */
export function validarSemana(semana: SemanaFormulario, ctx: z.RefinementCtx) {
  semana.dias.forEach((dia, d) => {
    if (!dia.abierto) return
    const nombre = nombreDia(dia.diaSemana)
    const ruta = (k: number, ...resto: string[]) => ['dias', d, 'franjas', k, ...resto]
    const validas: number[] = []

    dia.franjas.forEach((f, k) => {
      const inicioOk = HORA.test(f.horaInicio)
      const finOk = HORA.test(f.horaFin)
      if (!inicioOk)
        ctx.addIssue({ code: 'custom', message: 'Ingresá la hora de inicio', path: ruta(k, 'horaInicio') })
      if (!finOk)
        ctx.addIssue({ code: 'custom', message: 'Ingresá la hora de fin', path: ruta(k, 'horaFin') })
      if (!inicioOk || !finOk) return
      if (minutos(f.horaInicio) % 5 !== 0 || minutos(f.horaFin) % 5 !== 0) {
        ctx.addIssue({
          code: 'custom',
          message: `El ${nombre}, ${texto(f)}: las horas tienen que ser múltiplos de 5 minutos`,
          path: ruta(k),
        })
        return
      }
      if (minutos(f.horaInicio) >= minutos(f.horaFin)) {
        ctx.addIssue({
          code: 'custom',
          message: `El ${nombre}, ${texto(f)}: la hora de fin tiene que ser posterior a la de inicio`,
          path: ruta(k),
        })
        return
      }
      validas.push(k)
    })

    if (dia.franjas.length > MAX_FRANJAS_POR_DIA) {
      ctx.addIssue({
        code: 'custom',
        message: `El ${nombre} puede tener hasta ${MAX_FRANJAS_POR_DIA} franjas`,
        path: ruta(MAX_FRANJAS_POR_DIA),
      })
    }

    // Como el backend: ordenadas por inicio, el error va en la que empieza después. Las que se tocan valen.
    validas.sort((a, b) => minutos(dia.franjas[a].horaInicio) - minutos(dia.franjas[b].horaInicio))
    for (let i = 1; i < validas.length; i++) {
      const anterior = dia.franjas[validas[i - 1]]
      const actual = dia.franjas[validas[i]]
      if (minutos(actual.horaInicio) < minutos(anterior.horaFin)) {
        ctx.addIssue({
          code: 'custom',
          message: `El ${nombre}, ${texto(actual)} se superpone con ${texto(anterior)}`,
          path: ruta(validas[i]),
        })
      }
    }
  })
}

/** "10:00" → "10", "09:30" → "9:30". */
function horaCorta(hora: string) {
  const [h, m] = hora.split(':')
  return m === '00' ? String(Number(h)) : `${Number(h)}:${m}`
}

/**
 * Resumen para Ajustes: agrupa los días seguidos (de lunes a domingo) con las mismas franjas.
 * "Lun a sáb 10–20", "Lun a vie 9–13 y 14–20 · Sáb 10–14". Con más de dos grupos, "Abierto N días".
 */
export function resumenHorarios(franjas: FranjaHoraria[] | undefined) {
  if (!franjas) return undefined
  const semana = semanaDesdeFranjas(franjas)
  const claves = semana.dias.map((dia) =>
    dia.franjas.map((f) => `${horaCorta(f.horaInicio)}–${horaCorta(f.horaFin)}`).join(' y '),
  )

  const grupos: { desde: number; hasta: number; clave: string }[] = []
  claves.forEach((clave, i) => {
    if (!clave) return
    const ultimo = grupos.at(-1)
    if (ultimo && ultimo.hasta === i - 1 && ultimo.clave === clave) ultimo.hasta = i
    else grupos.push({ desde: i, hasta: i, clave })
  })

  if (grupos.length === 0) return 'Sin horarios'
  if (grupos.length > 2) return `Abierto ${claves.filter(Boolean).length} días`
  return grupos
    .map(({ desde, hasta, clave }) => {
      const primero = capitalizar(DIAS_SEMANA[desde].corto)
      const dias =
        desde === hasta
          ? primero
          : `${primero} ${hasta - desde === 1 ? 'y' : 'a'} ${DIAS_SEMANA[hasta].corto}`
      return `${dias} ${clave}`
    })
    .join(' · ')
}
