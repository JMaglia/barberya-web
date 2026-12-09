import type { ElementType, ReactNode } from 'react'
import { cx } from './cx'

type CaptionProps = {
  as?: ElementType
  className?: string
  children: ReactNode
}

/** Texto de detalle: 13px, apagado. Ej. "45 min · $8.000". */
export function Caption({ as: Tag = 'p', className, children }: CaptionProps) {
  return <Tag className={cx('text-detalle', className)}>{children}</Tag>
}
