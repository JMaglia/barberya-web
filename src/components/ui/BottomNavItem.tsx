import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { cx } from './cx'

type BottomNavItemProps = {
  to: string
  label: string
  /** Ícono de lucide con ICON_PROPS. */
  icon: ReactNode
  /** Activo solo con la ruta exacta (ej. el inicio de una sección). */
  end?: boolean
}

/** Pestaña de BottomNav. Activa en color texto, inactiva apagada (sin dorado). */
export function BottomNavItem({ to, label, icon, end }: BottomNavItemProps) {
  return (
    <li className="flex flex-1">
      <NavLink
        to={to}
        end={end}
        className={({ isActive }) =>
          cx(
            'flex min-h-16 flex-1 flex-col items-center justify-center gap-1 rounded-tarjeta text-[11px] font-semibold',
            'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-texto',
            isActive ? 'text-texto' : 'text-apagado',
          )
        }
      >
        <span aria-hidden>{icon}</span>
        {label}
      </NavLink>
    </li>
  )
}
