import { describe, expect, it } from 'vitest'
import { instanteEnZona, partesEnZona, sumarDias } from './fechasEnZona'

const BA = 'America/Argentina/Buenos_Aires'

describe('fechasEnZona', () => {
  it('arma el instante con el offset de la zona', () => {
    expect(instanteEnZona('2026-12-15', '00:00', BA)).toBe('2026-12-15T00:00:00-03:00')
    expect(instanteEnZona('2026-12-15', '14:30', BA)).toBe('2026-12-15T14:30:00-03:00')
  })

  it('acierta el offset en una zona con horario de verano', () => {
    expect(instanteEnZona('2026-01-15', '10:00', 'Europe/Madrid')).toBe('2026-01-15T10:00:00+01:00')
    expect(instanteEnZona('2026-07-15', '10:00', 'Europe/Madrid')).toBe('2026-07-15T10:00:00+02:00')
  })

  it('lee un instante UTC en la zona', () => {
    expect(partesEnZona('2026-12-15T02:30:00Z', BA)).toEqual({
      fecha: '2026-12-14',
      hora: '23:30',
      diaSemana: 1,
      anio: 2026,
      mes: 12,
      dia: 14,
    })
  })

  it('suma días cruzando meses y años', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01')
    expect(sumarDias('2027-03-01', -1)).toBe('2027-02-28')
  })
})
