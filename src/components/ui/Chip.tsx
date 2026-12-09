import type { ReactNode } from 'react'
import { chipBase, chipVariants, type ChipVariant } from './chipStyles'
import { cx } from './cx'

type ChipProps = {
  variant?: ChipVariant
  icon?: ReactNode
  className?: string
  children: ReactNode
}

/** Etiqueta de estado (ej. "Disponible hoy", "Sin turnos"). Para elegir (horarios), usá SelectableChip. */
export function Chip({ variant = 'neutro', icon, className, children }: ChipProps) {
  return (
    <span className={cx(chipBase, chipVariants[variant], className)}>
      {icon}
      {children}
    </span>
  )
}
