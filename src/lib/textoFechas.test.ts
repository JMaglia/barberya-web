import { describe, expect, it } from 'vitest'
import { diaSemanaCorto, nombreMes, textoFechaLarga } from './textoFechas'

describe('textoFechas', () => {
  it('fecha larga con el día de la semana', () => {
    expect(textoFechaLarga('2026-10-22')).toBe('Jueves 22 de octubre')
    expect(textoFechaLarga('2026-12-13')).toBe('Domingo 13 de diciembre')
  })

  it('nombre del mes y día corto', () => {
    expect(nombreMes(1)).toBe('Enero')
    expect(nombreMes(12)).toBe('Diciembre')
    expect(diaSemanaCorto(0)).toBe('Dom')
    expect(diaSemanaCorto(3)).toBe('Mié')
  })
})
