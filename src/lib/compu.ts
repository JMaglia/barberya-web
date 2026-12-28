import { useSyncExternalStore } from 'react'

/** La misma medida que `lg` de Tailwind (1024px). */
const DESDE_LG = '(min-width: 64rem)'

// jsdom no tiene matchMedia: ahí es como el celular.
const consulta = () => window.matchMedia?.(DESDE_LG)

/** Si la ventana es de compu (desde `lg`). Para lo que no se puede resolver con clases. */
export const esCompu = () => consulta()?.matches ?? false

function suscribir(avisar: () => void) {
  const lista = consulta()
  lista?.addEventListener('change', avisar)
  return () => lista?.removeEventListener('change', avisar)
}

/** Como `esCompu()`, y vuelve a renderizar cuando la ventana cruza `lg`. */
export const useEsCompu = () => useSyncExternalStore(suscribir, esCompu)
