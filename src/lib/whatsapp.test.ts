import { describe, expect, it } from 'vitest'
import { linkWhatsApp } from './whatsapp'

describe('WhatsApp', () => {
  it('celular argentino sin código de país: 549 adelante y sin el 0', () => {
    expect(linkWhatsApp('11 5555-5555', 'Hola')).toBe('https://wa.me/5491155555555?text=Hola')
    expect(linkWhatsApp('011 5555 5555', 'Hola')).toBe('https://wa.me/5491155555555?text=Hola')
  })

  it('con código de país se respeta', () => {
    expect(linkWhatsApp('+54 9 11 5555-5555', 'Hola')).toBe('https://wa.me/5491155555555?text=Hola')
    expect(linkWhatsApp('+598 99 123 456', 'Hola')).toBe('https://wa.me/59899123456?text=Hola')
    expect(linkWhatsApp('0054 9 351 555 5555', 'Hola')).toBe('https://wa.me/5493515555555?text=Hola')
  })

  it('sin celular o muy corto, no hay link', () => {
    expect(linkWhatsApp(null, 'Hola')).toBeNull()
    expect(linkWhatsApp('', 'Hola')).toBeNull()
    expect(linkWhatsApp('1234', 'Hola')).toBeNull()
  })
})
