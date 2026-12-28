import { vi } from 'vitest'

/**
 * Simula el ancho de la ventana para `esCompu()` (jsdom no tiene matchMedia). Devuelve `cambiar` para agrandarla o
 * achicarla (adentro de act). Se limpia con `vi.unstubAllGlobals()`.
 */
export function simularVentana(compu: boolean) {
  let actual = compu
  const avisos = new Set<() => void>()
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    get matches() {
      return media === '(min-width: 64rem)' && actual
    },
    addEventListener: (_tipo: string, avisar: () => void) => avisos.add(avisar),
    removeEventListener: (_tipo: string, avisar: () => void) => avisos.delete(avisar),
  }))
  return {
    cambiar(nueva: boolean) {
      actual = nueva
      avisos.forEach((avisar) => avisar())
    },
  }
}
