import { describe, expect, it } from 'vitest'
import { SLUG_FORMATO } from '../../lib/slug'
import { slugDesdeNombre } from './slugDesdeNombre'

describe('slugDesdeNombre (mismas reglas que SlugGenerador)', () => {
  it('saca acentos, pasa a minúsculas y separa con guiones', () => {
    expect(slugDesdeNombre('Peluquería Ñandú')).toBe('peluqueria-nandu')
    expect(slugDesdeNombre('  Barbería   Lucas!! ')).toBe('barberia-lucas')
  })

  it('a los cortos o reservados les antepone "barberia-"', () => {
    expect(slugDesdeNombre('JR')).toBe('barberia-jr')
    expect(slugDesdeNombre('Panel')).toBe('barberia-panel')
  })

  it('corta en 50 sin dejar guiones en la punta', () => {
    const slug = slugDesdeNombre(`${'a'.repeat(49)} b`)
    expect(slug).toBe('a'.repeat(49))
    expect(slug).toMatch(SLUG_FORMATO)
  })

  it('sin letras ni números queda vacío', () => {
    expect(slugDesdeNombre('¡¡!!')).toBe('')
  })
})
