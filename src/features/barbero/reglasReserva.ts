import type { BarberiaResponse } from '../../api/types'

export type ReglaReserva = keyof Pick<
  BarberiaResponse,
  'cancelarHastaHoras' | 'reservaMaxDias' | 'reservaMinMinutos' | 'pausaEntreTurnosMin'
>

/** "90" → "1 h 30 min". Para minutos sueltos (anticipación y pausa). */
export function textoMinutos(minutos: number): string {
  if (minutos < 60) return `${minutos} min`
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  return resto ? `${horas} h ${resto} min` : `${horas} h`
}

export function textoDias(dias: number): string {
  return dias === 1 ? '1 día' : `${dias} días`
}

type DefinicionRegla = {
  titulo: string
  ayuda: string
  /** Rango que valida el backend (ActualizarBarberiaRequest). */
  min: number
  max: number
  mensajeRango: string
  /** Opciones fijas que se muestran como chips. */
  opciones: readonly number[]
  texto: (valor: number) => string
}

/** Las cuatro reglas, en el orden de la pantalla. Los mensajes de rango son los mismos del backend. */
export const REGLAS: Record<ReglaReserva, DefinicionRegla> = {
  cancelarHastaHoras: {
    titulo: 'Cancelar hasta',
    ayuda: 'Pasado ese tiempo, el cliente ya no puede cancelar solo.',
    min: 0,
    max: 168,
    mensajeRango: 'Las horas para cancelar van de 0 a 168',
    opciones: [0, 2, 12, 24, 48],
    texto: (horas) => (horas === 0 ? 'Hasta el turno' : `${horas} h`),
  },
  reservaMaxDias: {
    titulo: 'Reservar con hasta',
    ayuda: 'Qué tan adelante pueden sacar turno.',
    min: 1,
    max: 365,
    mensajeRango: 'Los días de anticipación van de 1 a 365',
    opciones: [7, 15, 30, 60],
    texto: textoDias,
  },
  reservaMinMinutos: {
    titulo: 'Anticipación mínima',
    ayuda: 'Con cuánto tiempo antes, como mínimo, pueden reservar.',
    min: 0,
    max: 1440,
    mensajeRango: 'La anticipación mínima va de 0 a 1440 minutos',
    opciones: [0, 30, 60, 120, 720],
    texto: (minutos) => (minutos === 0 ? 'Sin mínimo' : textoMinutos(minutos)),
  },
  pausaEntreTurnosMin: {
    titulo: 'Pausa entre turnos',
    ayuda: 'Tiempo libre para limpiar y preparar.',
    min: 0,
    max: 120,
    mensajeRango: 'La pausa entre turnos va de 0 a 120 minutos',
    opciones: [0, 5, 10, 15],
    texto: (minutos) => (minutos === 0 ? 'Sin pausa' : textoMinutos(minutos)),
  },
}

export const NOMBRES_REGLAS = Object.keys(REGLAS) as ReglaReserva[]

/** Opciones fijas más el valor actual si no es una de ellas (así nunca se pierde un valor cargado), ordenadas. */
export function opcionesConValor(regla: ReglaReserva, valorActual: number | undefined): number[] {
  const opciones = REGLAS[regla].opciones
  if (valorActual === undefined || opciones.includes(valorActual)) return [...opciones]
  return [...opciones, valorActual].sort((a, b) => a - b)
}

/** Resumen corto para Ajustes. */
export function resumenCancelacion(horas: number): string {
  return horas === 0 ? 'Cancelan hasta el turno' : `Cancelan hasta ${horas} h antes`
}
