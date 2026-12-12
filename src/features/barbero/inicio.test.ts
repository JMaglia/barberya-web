import { describe, expect, it } from 'vitest'
import { AHORA, turnosDeHoy } from './estadisticasDePrueba'
import { proximosTurnos } from './inicio'

describe('proximosTurnos', () => {
  it('quedan los confirmados que no terminaron, por hora, con el que está pasando en curso', () => {
    expect(proximosTurnos(turnosDeHoy(), AHORA).map(({ turno, enCurso }) => [turno.id, enCurso])).toEqual([
      [3, true],
      [4, false],
      [5, false],
    ])
  })

  it('un turno que termina justo ahora ya no queda; uno que empieza justo ahora está en curso', () => {
    const [, juan] = turnosDeHoy()
    const fin = new Date(juan.fin)
    expect(proximosTurnos([juan], fin)).toEqual([])
    expect(proximosTurnos([juan], new Date(juan.inicio))).toEqual([{ turno: juan, enCurso: true }])
  })

  it('no cuenta cancelados, ausentes ni completados', () => {
    const [, juan] = turnosDeHoy()
    const temprano = new Date(Date.parse(juan.inicio) - 60000)
    for (const estado of ['CANCELADO', 'AUSENTE', 'COMPLETADO'] as const) {
      expect(proximosTurnos([{ ...juan, estado }], temprano)).toEqual([])
    }
  })
})
