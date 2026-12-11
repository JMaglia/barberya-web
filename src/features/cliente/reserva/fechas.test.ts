import { describe, expect, it } from 'vitest'
import {
  agruparPorMomento,
  etiquetaDia,
  horaCorta,
  textoDia,
  textoDiaYHora,
  textoFechaLarga,
  zonaDe,
} from './fechas'

const BA = 'America/Argentina/Buenos_Aires'

describe('fechas de la reserva', () => {
  it('textos de día y hora en la zona de la barbería', () => {
    expect(textoDia('2026-12-17')).toBe('Jueves 17')
    expect(etiquetaDia('2026-12-17')).toEqual({ corto: 'jue', numero: 17 })
    // 20:00 UTC son las 17:00 en Buenos Aires.
    expect(textoDiaYHora('2026-12-17T20:00:00Z', BA)).toBe('Jueves 17 · 17:00')
    expect(textoDiaYHora('2026-12-17T17:00:00-03:00', BA)).toBe('Jueves 17 · 17:00')
    expect(textoFechaLarga('2026-12-17T17:00:00-03:00', BA)).toBe('Jueves 17 de diciembre · 17:00')
  })

  it('un horario de madrugada en UTC sigue siendo del día anterior en Argentina', () => {
    expect(textoDiaYHora('2026-12-18T01:30:00Z', BA)).toBe('Jueves 17 · 22:30')
  })

  it('horaCorta', () => {
    expect(horaCorta('20:00')).toBe('20 h')
    expect(horaCorta('09:30')).toBe('9:30 h')
  })

  it('zonaDe usa Buenos Aires si no viene', () => {
    expect(zonaDe(undefined)).toBe(BA)
    expect(zonaDe({ zonaHoraria: 'America/Argentina/Cordoba' })).toBe('America/Argentina/Cordoba')
  })

  it('agrupa en Mañana, Tarde y Noche y saca los grupos vacíos', () => {
    const horarios = ['2026-12-17T09:00:00-03:00', '2026-12-17T11:45:00-03:00', '2026-12-17T19:00:00-03:00']
    expect(agruparPorMomento(horarios, BA)).toEqual([
      {
        momento: 'manana',
        titulo: 'Mañana',
        horarios: [
          { instante: horarios[0], hora: '09:00' },
          { instante: horarios[1], hora: '11:45' },
        ],
      },
      { momento: 'noche', titulo: 'Noche', horarios: [{ instante: horarios[2], hora: '19:00' }] },
    ])
  })
})
