import type { ComponentPropsWithRef, ReactNode } from 'react'
import { chipBase, chipVariants, type ChipVariant } from './chipStyles'
import { cx } from './cx'

type SelectableChipProps = Omit<ComponentPropsWithRef<'button'>, 'children'> & {
  variant?: ChipVariant
  icon?: ReactNode
  /** Elegido: fondo oro y texto oscuro. */
  selected: boolean
  children: ReactNode
}

/** Chip que se elige (ej. horarios). Es un botón con aria-pressed. */
export function SelectableChip({
  variant = 'neutro',
  icon,
  selected,
  className,
  children,
  type = 'button',
  ...props
}: SelectableChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cx(
        chipBase,
        'min-h-9 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
        'disabled:cursor-not-allowed disabled:opacity-50',
        selected ? 'bg-oro text-sobre-oro' : chipVariants[variant],
        className,
      )}
      {...props}
    >
      {icon}
      {children}
    </button>
  )
}
