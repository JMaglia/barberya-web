import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FranjaHoraria } from '../../../api/types'
import { estadoApertura, textoApertura } from './estadoApertura'
import { hoyEnZona } from './fechas'

const BA = 'America/Argentina/Buenos_Aires'
// Martes (2) a sábado (6) de 10 a 20, con un corte al mediodía el sábado.
const semana: FranjaHoraria[] = [2, 3, 4, 5].map((diaSemana) => ({
  diaSemana,
  horaInicio: '10:00',
  horaFin: '20:00',
}))
semana.push(
  { diaSemana: 6, horaInicio: '09:30', horaFin: '13:00' },
  { diaSemana: 6, horaInicio: '15:00', horaFin: '19:00' },
)

/** Instante de una hora de pared de Buenos Aires (UTC-3, sin horario de verano). */
const enBA = (fecha: string, hora: string) => new Date(`${fecha}T${hora}:00-03:00`)

const texto = (franjas: FranjaHoraria[], ahora: Date) => {
  const estado = estadoApertura(franjas, ahora, BA)
  return estado && textoApertura(estado)
}

describe('estadoApertura', () => {
  it('abierto: dice a qué hora cierra', () => {
    expect(texto(semana, enBA('2026-12-10', '17:00'))).toBe('Abierto · cierra 20 h') // jueves
  })

  it('antes de abrir: abre hoy', () => {
    expect(texto(semana, enBA('2026-12-10', '08:15'))).toBe('Cerrado · abre hoy 10 h')
  })

  it('después de cerrar: abre mañana', () => {
    expect(texto(semana, enBA('2026-12-10', '20:00'))).toBe('Cerrado · abre mañana 10 h')
  })

  it('en el corte del mediodía: abre hoy a la tarde; con minutos, "15:30 h"', () => {
    const conMinutos = semana.map((f) => (f.horaInicio === '15:00' ? { ...f, horaInicio: '15:30' } : f))
    expect(texto(conMinutos, enBA('2026-12-12', '14:00'))).toBe('Cerrado · abre hoy 15:30 h') // sábado
  })

  it('varios días cerrado: abre el martes', () => {
    expect(texto(semana, enBA('2026-12-12', '19:30'))).toBe('Cerrado · abre el martes 10 h') // sábado a la noche
  })

  it('une franjas que se solapan o se tocan para saber a qué hora cierra', () => {
    const solapadas: FranjaHoraria[] = [
      { diaSemana: 4, horaInicio: '10:00', horaFin: '14:00' },
      { diaSemana: 4, horaInicio: '13:00', horaFin: '18:00' },
      { diaSemana: 4, horaInicio: '18:00', horaFin: '21:00' },
    ]
    expect(texto(solapadas, enBA('2026-12-10', '11:00'))).toBe('Abierto · cierra 21 h')
  })

  it('sin horarios: null', () => {
    expect(estadoApertura([], new Date(), BA)).toBeNull()
  })
})

describe('con el navegador en otra zona', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.useRealTimers()
  })

  it('"hoy" y la apertura salen de la zona de la barbería, no de la del navegador', () => {
    vi.stubEnv('TZ', 'Asia/Tokyo')
    vi.useFakeTimers({ toFake: ['Date'] })
    // Jueves 10 a las 23:30 en Buenos Aires = viernes 11 a las 11:30 en Tokio.
    vi.setSystemTime(new Date('2026-12-11T02:30:00Z'))
    expect(new Date().getDate()).toBe(11) // el "navegador" ya está en el viernes

    expect(hoyEnZona(BA)).toBe('2026-12-10')
    expect(texto(semana, new Date())).toBe('Cerrado · abre mañana 10 h')
  })
})
