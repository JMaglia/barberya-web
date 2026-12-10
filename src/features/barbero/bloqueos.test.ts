import { describe, expect, it } from 'vitest'
import { pedidoBloqueo, rangoProximos, textoBloqueo } from './bloqueos'
import { bloqueoEsquema } from './esquemas'

const BA = 'America/Argentina/Buenos_Aires'

describe('pedidoBloqueo', () => {
  it('día completo: de las 00:00 del primero a las 00:00 del día siguiente al último', () => {
    expect(
      pedidoBloqueo(
        { diaCompleto: true, inicio: '2026-12-15', fin: '2026-12-17', motivo: '  Vacaciones ' },
        BA,
      ),
    ).toEqual({
      inicio: '2026-12-15T00:00:00-03:00',
      fin: '2026-12-18T00:00:00-03:00',
      motivo: 'Vacaciones',
    })
  })

  it('con horas, interpreta los datetime-local en la zona y sin motivo no lo manda', () => {
    expect(
      pedidoBloqueo(
        { diaCompleto: false, inicio: '2026-12-15T14:00', fin: '2026-12-15T18:30', motivo: ' ' },
        BA,
      ),
    ).toEqual({ inicio: '2026-12-15T14:00:00-03:00', fin: '2026-12-15T18:30:00-03:00' })
  })
})

describe('textoBloqueo', () => {
  it('lee los días completos en la zona de la barbería', () => {
    expect(textoBloqueo({ inicio: '2026-12-15T03:00:00Z', fin: '2026-12-18T03:00:00Z' }, BA)).toBe(
      'Mar 15 dic al jue 17 dic',
    )
    expect(textoBloqueo({ inicio: '2026-12-15T03:00:00Z', fin: '2026-12-16T03:00:00Z' }, BA)).toBe(
      'Mar 15 dic, todo el día',
    )
  })

  it('con horas, en el mismo día o en días distintos', () => {
    expect(textoBloqueo({ inicio: '2026-12-15T17:00:00Z', fin: '2026-12-15T21:00:00Z' }, BA)).toBe(
      'Mar 15 dic, 14:00 a 18:00',
    )
    expect(textoBloqueo({ inicio: '2026-12-15T17:00:00Z', fin: '2026-12-16T13:00:00Z' }, BA)).toBe(
      'Mar 15 dic 14:00 al mié 16 dic 10:00',
    )
  })
})

describe('rangoProximos', () => {
  it('va de ahora a 92 días', () => {
    expect(rangoProximos(new Date('2026-12-10T12:00:00Z'))).toEqual({
      desde: '2026-12-10T12:00:00.000Z',
      hasta: '2027-03-12T12:00:00.000Z',
    })
  })
})

describe('bloqueoEsquema', () => {
  const ahora = () => new Date('2026-12-10T12:00:00Z')
  const esquema = bloqueoEsquema(BA, ahora)

  function errores(datos: { diaCompleto: boolean; inicio: string; fin: string; motivo?: string }) {
    const resultado = esquema.safeParse({ motivo: '', ...datos })
    return resultado.success ? [] : resultado.error.issues.map((i) => [i.path.join('.'), i.message])
  }

  it('acepta un bloqueo válido (el mismo día completo vale)', () => {
    expect(errores({ diaCompleto: true, inicio: '2026-12-15', fin: '2026-12-15' })).toEqual([])
  })

  it('valida lo mismo que el backend, con sus mensajes', () => {
    expect(errores({ diaCompleto: true, inicio: '', fin: '' })).toEqual([
      ['inicio', 'Ingresá el inicio del bloqueo'],
      ['fin', 'Ingresá el fin del bloqueo'],
    ])
    expect(errores({ diaCompleto: false, inicio: '2026-12-15T18:00', fin: '2026-12-15T18:00' })).toEqual([
      ['fin', 'El fin tiene que ser posterior al inicio'],
    ])
    expect(errores({ diaCompleto: true, inicio: '2026-12-01', fin: '2026-12-09' })).toEqual([
      ['fin', 'El bloqueo ya terminó: el fin tiene que ser futuro'],
    ])
    expect(errores({ diaCompleto: true, inicio: '2028-01-10', fin: '2028-01-12' })).toEqual([
      ['inicio', 'El bloqueo puede empezar como mucho dentro de un año'],
    ])
    expect(errores({ diaCompleto: true, inicio: '2026-12-15', fin: '2027-03-31' })).toEqual([
      ['fin', 'Un bloqueo puede durar hasta 90 días'],
    ])
    expect(
      errores({ diaCompleto: true, inicio: '2026-12-15', fin: '2026-12-16', motivo: 'x'.repeat(121) }),
    ).toEqual([['motivo', 'El motivo puede tener hasta 120 caracteres']])
  })
})
