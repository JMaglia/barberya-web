import { act } from '@testing-library/react'
import { vi } from 'vitest'

export const UA = {
  android:
    'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
  iphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15',
  windows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
}

type Dispositivo = {
  /** Abierta desde el ícono (display-mode: standalone). */
  desdeIcono?: boolean
  /** navigator.standalone, solo de iOS. */
  standalone?: boolean
  tactil?: boolean
}

/** Simula el navegador para `useAgregarAInicio`. Se limpia con `limpiarDispositivo()`. */
export function simularDispositivo(userAgent: string, { desdeIcono, standalone, tactil }: Dispositivo = {}) {
  const definir = (clave: string, value: unknown) =>
    Object.defineProperty(navigator, clave, { value, configurable: true })
  definir('userAgent', userAgent)
  definir('maxTouchPoints', tactil ? 5 : 0)
  if (standalone !== undefined) definir('standalone', standalone)
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    matches: media === '(display-mode: standalone)' && desdeIcono === true,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

export function limpiarDispositivo() {
  // Lo definido en la instancia tapa al del prototipo de jsdom.
  for (const clave of ['userAgent', 'maxTouchPoints', 'standalone']) Reflect.deleteProperty(navigator, clave)
  vi.unstubAllGlobals()
  localStorage.clear()
}

/** El navegador ofrece su propio aviso. Hace falta `escucharAgregarAInicio()`. */
export function ofrecerPrompt(prompt: () => Promise<unknown> = () => Promise.resolve()) {
  const mostrar = vi.fn(prompt)
  const evento = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: mostrar,
    userChoice: Promise.resolve({ outcome: 'accepted' }),
  })
  act(() => void window.dispatchEvent(evento))
  return { evento, prompt: mostrar }
}
