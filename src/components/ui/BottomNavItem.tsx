import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { cx } from './cx'

type BottomNavItemProps = {
  to: string
  label: string
  /** Ícono de 22px. */
  icon: ReactNode
  /** Activo solo con la ruta exacta (ej. el inicio de una sección). */
  end?: boolean
}

/** Pestaña de BottomNav. La activa va en dorado (es lo seleccionado); las demás, apagadas. */
export function BottomNavItem({ to, label, icon, end }: BottomNavItemProps) {
  return (
    <li className="flex">
      <NavLink
        to={to}
        end={end}
        className={({ isActive }) =>
          cx(
            'flex min-h-12 min-w-[62px] flex-col items-center justify-center gap-1 rounded-tarjeta text-[11px] font-semibold',
            'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-texto',
            isActive ? 'text-oro-texto' : 'text-apagado',
          )
        }
      >
        <span aria-hidden>{icon}</span>
        {label}
      </NavLink>
    </li>
  )
}
