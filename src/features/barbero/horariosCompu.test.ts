import { describe, expect, it } from 'vitest'
import { semanaDesdeFranjas } from './horarios'
import { diasParaCopiarLunes, MARCAS, resumenSemana, textoHoras, tramoFranja } from './horariosCompu'

const f = (diaSemana: number, horaInicio: string, horaFin: string) => ({ diaSemana, horaInicio, horaFin })

describe('tramoFranja', () => {
  it('ubica la franja entre las 8 y las 22', () => {
    expect(MARCAS).toEqual([8, 10, 12, 14, 16, 18, 20, 22])
    expect(tramoFranja({ horaInicio: '08:00', horaFin: '15:00' })).toEqual({ izquierda: 0, ancho: 50 })
    expect(tramoFranja({ horaInicio: '15:00', horaFin: '22:00' })).toEqual({ izquierda: 50, ancho: 50 })
  })

  it('recorta lo que queda afuera y no dibuja lo incompleto', () => {
    expect(tramoFranja({ horaInicio: '06:00', horaFin: '23:30' })).toEqual({ izquierda: 0, ancho: 100 })
    expect(tramoFranja({ horaInicio: '06:00', horaFin: '07:30' })).toBeNull()
    expect(tramoFranja({ horaInicio: '', horaFin: '10:00' })).toBeNull()
    expect(tramoFranja({ horaInicio: '12:00', horaFin: '10:00' })).toBeNull()
  })
})

describe('diasParaCopiarLunes', () => {
  it('los demás abiertos; ninguno si el lunes está cerrado', () => {
    expect(diasParaCopiarLunes(semanaDesdeFranjas([f(1, '10:00', '20:00'), f(3, '9:00', '12:00')]))).toEqual([
      2,
    ])
    expect(diasParaCopiarLunes(semanaDesdeFranjas([f(3, '09:00', '12:00')]))).toEqual([])
  })
})

describe('resumenSemana', () => {
  it('suma días y horas, con la primera y la última', () => {
    const semana = semanaDesdeFranjas([
      f(1, '10:00', '13:30'),
      f(1, '15:00', '20:00'),
      f(6, '07:00', '12:00'),
    ])
    expect(resumenSemana(semana)).toEqual({ diasAbiertos: 2, minutos: 810, desde: '07:00', hasta: '20:00' })
    expect(textoHoras(810)).toBe('13 h 30 min')
    expect(textoHoras(600)).toBe('10 h')
  })

  it('sin horarios, o con el día cerrado, no cuenta nada', () => {
    const semana = semanaDesdeFranjas([f(1, '10:00', '20:00')])
    semana.dias[0].abierto = false
    expect(resumenSemana(semana)).toEqual({ diasAbiertos: 0, minutos: 0, desde: null, hasta: null })
  })
})
