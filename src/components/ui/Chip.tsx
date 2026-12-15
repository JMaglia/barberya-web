import type { ReactNode } from 'react'
import { chipSizes, chipVariants, type ChipSize, type ChipVariant } from './chipStyles'
import { cx } from './cx'

type ChipProps = {
  variant?: ChipVariant
  /** `sm` (12px) para las filas de una lista. */
  size?: ChipSize
  icon?: ReactNode
  className?: string
  children: ReactNode
}

/** Etiqueta de estado (ej. "Disponible hoy", "Sin turnos"). Para elegir (horarios), usá SelectableChip. */
export function Chip({ variant = 'neutro', size = 'md', icon, className, children }: ChipProps) {
  return (
    <span className={cx(chipSizes[size], chipVariants[variant], className)}>
      {icon}
      {children}
    </span>
  )
}
