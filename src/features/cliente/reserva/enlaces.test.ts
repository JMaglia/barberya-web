import { describe, expect, it, vi } from 'vitest'
import { descargarArchivo, urlComoLlegar } from './enlaces'

describe('enlaces', () => {
  it('urlComoLlegar busca la dirección en Google Maps', () => {
    expect(urlComoLlegar('Av. Corrientes 1234, CABA')).toBe(
      'https://www.google.com/maps/search/?api=1&query=Av.%20Corrientes%201234%2C%20CABA',
    )
  })

  it('descargarArchivo hace click en un link con el nombre y después revoca el object URL', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:turno')
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe('turno-5.ics')
      expect(this.href).toBe('blob:turno')
    })

    descargarArchivo(new Blob(['ICS']), 'turno-5.ics')

    expect(click).toHaveBeenCalledTimes(1)
    await vi.waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:turno'))
    expect(document.querySelector('a[download]')).toBeNull()
  })
})
