import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import indexHtml from '../../index.html?raw'
import { CLAVE_TEMA, guardarTema, leerTema } from './tema'

const html = document.documentElement
const limpiar = () => {
  localStorage.clear()
  delete html.dataset.tema
}
beforeEach(limpiar)
afterEach(limpiar)

/** Almacenamiento bloqueado (ej. cookies desactivadas). */
function bloquearStorage() {
  const fallar = () => {
    throw new DOMException('bloqueado', 'SecurityError')
  }
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(fallar)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(fallar)
  vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(fallar)
}

describe('tema', () => {
  it('sin nada guardado, o con un valor desconocido, sigue al celular', () => {
    expect(leerTema()).toBe('sistema')
    localStorage.setItem(CLAVE_TEMA, 'violeta')
    expect(leerTema()).toBe('sistema')
  })

  it.each(['oscuro', 'claro'] as const)('guarda y aplica %s', (tema) => {
    guardarTema(tema)
    expect(html.dataset.tema).toBe(tema)
    expect(leerTema()).toBe(tema)
  })

  it('"sistema" saca el atributo y lo guardado: decide la media query', () => {
    guardarTema('claro')
    guardarTema('sistema')
    expect(html).not.toHaveAttribute('data-tema')
    expect(localStorage.getItem(CLAVE_TEMA)).toBeNull()
    expect(leerTema()).toBe('sistema')
  })

  it('si el almacenamiento falla, no rompe y el tema se aplica igual', () => {
    bloquearStorage()
    expect(leerTema()).toBe('sistema')
    guardarTema('claro')
    expect(html.dataset.tema).toBe('claro')
  })
})

describe('script de index.html', () => {
  const codigo = /<script>([\s\S]*?)<\/script>/.exec(indexHtml)?.[1] ?? ''
  const correr = () => new Function(codigo)()

  it('va antes de la app', () => {
    expect(codigo).not.toBe('')
    expect(indexHtml.indexOf('<script>')).toBeLessThan(indexHtml.indexOf('<body>'))
  })

  it.each(['oscuro', 'claro'] as const)('aplica %s, el que guardó Ajustes', (tema) => {
    guardarTema(tema)
    delete html.dataset.tema
    correr()
    expect(html.dataset.tema).toBe(tema)
  })

  it('sin tema guardado, con uno desconocido o con el almacenamiento bloqueado, no pone nada', () => {
    correr()
    localStorage.setItem(CLAVE_TEMA, 'violeta')
    correr()
    bloquearStorage()
    correr()
    expect(html).not.toHaveAttribute('data-tema')
  })
})
