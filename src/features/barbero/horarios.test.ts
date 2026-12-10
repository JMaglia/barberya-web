import { describe, expect, it } from 'vitest'
import type { FranjaHoraria } from '../../api/types'
import { semanaEsquema } from './esquemas'
import {
  aplanarSemana,
  resumenHorarios,
  semanaDesdeFranjas,
  ubicarErroresApi,
  type SemanaFormulario,
} from './horarios'

const f = (diaSemana: number, horaInicio: string, horaFin: string): FranjaHoraria => ({
  diaSemana,
  horaInicio,
  horaFin,
})

describe('semanaDesdeFranjas', () => {
  it('arma la semana de lunes a domingo, ordena por inicio y deja cerrados los días sin franjas', () => {
    const semana = semanaDesdeFranjas([
      f(1, '14:00', '20:00'),
      f(0, '10:00', '13:00'),
      f(1, '09:00', '13:00'),
    ])

    expect(semana.dias.map((d) => d.diaSemana)).toEqual([1, 2, 3, 4, 5, 6, 0])
    expect(semana.dias[0]).toEqual({
      diaSemana: 1,
      abierto: true,
      franjas: [
        { horaInicio: '09:00', horaFin: '13:00' },
        { horaInicio: '14:00', horaFin: '20:00' },
      ],
    })
    expect(semana.dias[1]).toEqual({ diaSemana: 2, abierto: false, franjas: [] })
    expect(semana.dias[6].abierto).toBe(true)
  })
})

describe('aplanarSemana', () => {
  it('manda solo los días abiertos, de lunes a domingo, y recuerda dónde está cada franja', () => {
    const semana = semanaDesdeFranjas([
      f(0, '10:00', '13:00'),
      f(1, '09:00', '13:00'),
      f(1, '14:00', '20:00'),
    ])
    semana.dias[1] = { diaSemana: 2, abierto: false, franjas: [{ horaInicio: '08:00', horaFin: '09:00' }] }

    const { franjas, ubicaciones } = aplanarSemana(semana)

    expect(franjas).toEqual([f(1, '09:00', '13:00'), f(1, '14:00', '20:00'), f(0, '10:00', '13:00')])
    expect(ubicaciones).toEqual([
      { dia: 0, franja: 0 },
      { dia: 0, franja: 1 },
      { dia: 6, franja: 0 },
    ])
  })
})

describe('ubicarErroresApi', () => {
  const ubicaciones = [
    { dia: 0, franja: 0 },
    { dia: 0, franja: 1 },
    { dia: 6, franja: 0 },
  ]

  it('pasa [i] a la franja y [i].campo al campo', () => {
    const { ubicados, sinUbicar } = ubicarErroresApi(
      {
        '[2]': 'El domingo, 10:07–13:00: las horas tienen que ser múltiplos de 5 minutos',
        '[1].horaFin': 'Ingresá la hora de fin',
        '[0].horaInicio': 'Ingresá la hora de inicio',
        '[1].diaSemana': 'El día va de 0 (domingo) a 6 (sábado)',
      },
      ubicaciones,
    )

    expect(ubicados).toEqual([
      {
        ruta: 'dias.6.franjas.0',
        mensaje: 'El domingo, 10:07–13:00: las horas tienen que ser múltiplos de 5 minutos',
      },
      { ruta: 'dias.0.franjas.1.horaFin', mensaje: 'Ingresá la hora de fin' },
      { ruta: 'dias.0.franjas.0.horaInicio', mensaje: 'Ingresá la hora de inicio' },
      { ruta: 'dias.0.franjas.1', mensaje: 'El día va de 0 (domingo) a 6 (sábado)' },
    ])
    expect(sinUbicar).toEqual([])
  })

  it('deja sin ubicar las claves que no son de una franja o con un índice que no existe', () => {
    const { ubicados, sinUbicar } = ubicarErroresApi(
      { franjas: 'Mandá la lista', '[9]': 'Otra' },
      ubicaciones,
    )

    expect(ubicados).toEqual([])
    expect(sinUbicar).toEqual(['Mandá la lista', 'Otra'])
  })
})

describe('semanaEsquema', () => {
  function errores(semana: SemanaFormulario) {
    const resultado = semanaEsquema.safeParse(semana)
    return resultado.success ? [] : resultado.error.issues.map((i) => [i.path.join('.'), i.message])
  }

  const lunes = (...franjas: [string, string][]): SemanaFormulario => ({
    dias: [
      {
        diaSemana: 1,
        abierto: true,
        franjas: franjas.map(([horaInicio, horaFin]) => ({ horaInicio, horaFin })),
      },
    ],
  })

  it('acepta franjas que se tocan e ignora los días cerrados', () => {
    expect(errores(lunes(['09:00', '13:00'], ['13:00', '17:00']))).toEqual([])
    expect(
      errores({ dias: [{ diaSemana: 1, abierto: false, franjas: [{ horaInicio: '', horaFin: '' }] }] }),
    ).toEqual([])
  })

  it('permite hasta 4 franjas por día', () => {
    const cinco = lunes(
      ['08:00', '09:00'],
      ['10:00', '11:00'],
      ['12:00', '13:00'],
      ['14:00', '15:00'],
      ['16:00', '17:00'],
    )
    expect(errores(cinco)).toEqual([['dias.0.franjas.4', 'El lunes puede tener hasta 4 franjas']])
  })

  it('marca las horas vacías en su campo', () => {
    expect(errores(lunes(['', '13:00']))).toEqual([
      ['dias.0.franjas.0.horaInicio', 'Ingresá la hora de inicio'],
    ])
  })
})

describe('resumenHorarios', () => {
  const semanaLaboral = [1, 2, 3, 4, 5, 6].map((d) => f(d, '10:00', '20:00'))

  it('agrupa los días seguidos con las mismas franjas', () => {
    expect(resumenHorarios(semanaLaboral)).toBe('Lun a sáb 10–20')
    expect(resumenHorarios([f(6, '10:00', '14:00'), f(0, '10:00', '14:00')])).toBe('Sáb y dom 10–14')
    expect(resumenHorarios([f(3, '09:30', '18:00')])).toBe('Mié 9:30–18')
  })

  it('muestra el turno partido y hasta dos grupos', () => {
    const partido = [1, 2, 3, 4, 5].flatMap((d) => [f(d, '09:00', '13:00'), f(d, '14:00', '20:00')])
    expect(resumenHorarios([...partido, f(6, '10:00', '14:00')])).toBe('Lun a vie 9–13 y 14–20 · Sáb 10–14')
  })

  it('con más de dos grupos cuenta los días; sin franjas, "Sin horarios"; cargando, nada', () => {
    expect(resumenHorarios([f(1, '10:00', '20:00'), f(3, '10:00', '20:00'), f(5, '10:00', '20:00')])).toBe(
      'Abierto 3 días',
    )
    expect(resumenHorarios([])).toBe('Sin horarios')
    expect(resumenHorarios(undefined)).toBeUndefined()
  })
})
