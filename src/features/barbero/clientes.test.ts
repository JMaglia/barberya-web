import { describe, expect, it } from 'vitest'
import {
  agruparPorAnio,
  idDeRuta,
  proximoTurno,
  textoDesde,
  textoHace,
  textoVisitas,
  ultimosCortes,
} from './clientes'
import { AHORA, historialDePrueba } from './clientesDePrueba'

const ZONA = 'America/Argentina/Buenos_Aires'

describe('textoHace', () => {
  it('cuenta días de calendario en la zona de la barbería', () => {
    expect(textoHace('2026-12-10T08:00:00-03:00', AHORA, ZONA)).toBe('hoy')
    // 23:30 del 9 en Buenos Aires es el 10 en UTC, pero para la barbería fue ayer.
    expect(textoHace('2026-12-09T23:30:00-03:00', AHORA, ZONA)).toBe('ayer')
    expect(textoHace('2026-11-27T10:00:00-03:00', AHORA, ZONA)).toBe('hace 13 días')
    expect(textoHace('2026-09-01T10:00:00-03:00', AHORA, ZONA)).toBe('hace 3 meses')
    expect(textoHace('2025-11-01T10:00:00-03:00', AHORA, ZONA)).toBe('hace 1 año')
    expect(textoHace('2023-11-01T10:00:00-03:00', AHORA, ZONA)).toBe('hace 3 años')
  })
})

describe('textoVisitas', () => {
  it('junta las visitas con la última', () => {
    expect(textoVisitas(10, '2026-11-27T10:00:00-03:00', AHORA, ZONA)).toBe('10 visitas · hace 13 días')
    expect(textoVisitas(1, '2026-12-10T08:00:00-03:00', AHORA, ZONA)).toBe('1 visita · hoy')
  })

  it('sin visitas lo dice', () => {
    expect(textoVisitas(0, null, AHORA, ZONA)).toBe('Sin visitas todavía')
  })
})

describe('textoDesde', () => {
  it('mes y año de la fecha de alta, en la zona', () => {
    expect(textoDesde('2025-10-03T10:00:00-03:00', ZONA)).toBe('desde octubre 2025')
    // 1/1 a las 01:00 UTC todavía es 31/12 en Buenos Aires.
    expect(textoDesde('2026-01-01T01:00:00Z', ZONA)).toBe('desde diciembre 2025')
  })
})

describe('proximoTurno', () => {
  it('el confirmado futuro más cercano (el historial viene del más nuevo al más viejo)', () => {
    expect(proximoTurno(historialDePrueba, AHORA)?.id).toBe(106)
  })

  it('null si no hay confirmados futuros', () => {
    expect(proximoTurno(historialDePrueba.slice(2), AHORA)).toBeNull()
    // Un confirmado que ya empezó no es "próximo".
    const empezado = { ...historialDePrueba[1], inicio: '2026-12-10T08:30:00-03:00' }
    expect(proximoTurno([empezado], AHORA)).toBeNull()
  })
})

describe('ultimosCortes', () => {
  it('los últimos completados, sin ausentes ni confirmados', () => {
    expect(ultimosCortes(historialDePrueba).map((t) => t.id)).toEqual([105, 103, 102])
    expect(ultimosCortes(historialDePrueba, 1).map((t) => t.id)).toEqual([105])
  })
})

describe('agruparPorAnio', () => {
  it('agrupa por año en el orden en que viene', () => {
    const grupos = agruparPorAnio(historialDePrueba, ZONA)
    expect(grupos.map((g) => g.anio)).toEqual([2026, 2025])
    expect(grupos[0].turnos.map((t) => t.id)).toEqual([107, 106, 105, 104, 103])
    expect(grupos[1].turnos.map((t) => t.id)).toEqual([102, 101])
  })
})

describe('idDeRuta', () => {
  it('solo enteros positivos', () => {
    expect(idDeRuta('5')).toBe(5)
    expect(idDeRuta('0')).toBeNull()
    expect(idDeRuta('-1')).toBeNull()
    expect(idDeRuta('abc')).toBeNull()
    expect(idDeRuta('1e3')).toBeNull()
    expect(idDeRuta(undefined)).toBeNull()
    expect(idDeRuta(null)).toBeNull()
  })
})
