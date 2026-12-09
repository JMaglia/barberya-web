import type { ElementType, ReactNode } from 'react'
import { cx } from './cx'

type LabelProps = {
  /** Elemento a renderizar (span por defecto; h2/h3 si es el título de una sección). */
  as?: ElementType
  className?: string
  children: ReactNode
}

/** Etiqueta en mayúsculas: 11px, 700, espaciado .16em, apagado. Ej. "ELEGÍ BARBERO". */
export function Label({ as: Tag = 'span', className, children }: LabelProps) {
  return <Tag className={cx('block text-etiqueta', className)}>{children}</Tag>
}
