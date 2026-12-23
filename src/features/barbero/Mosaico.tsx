import type { ReactNode } from 'react'
import { cx } from '../../components/ui'

/**
 * Cuadradito redondeado con un ícono adentro (diseño: "mosaico de ícono"). Tamaño, fondo y color van en `className`
 * (ej. `size-9 bg-neutro-bg text-crema`). Es decorativo: el nombre lo lleva la fila o el link.
 */
export function Mosaico({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span aria-hidden className={cx('inline-flex shrink-0 items-center justify-center rounded-xl', className)}>
      {children}
    </span>
  )
}
