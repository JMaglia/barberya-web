import type { ReactNode } from 'react'

type BottomNavProps = {
  /** Nombre accesible, ej. "Secciones del panel". */
  label: string
  /** Los <BottomNavItem /> de la sección. */
  children: ReactNode
}

/** Barra de navegación fija abajo. Solo la estructura: las pestañas las define cada sección. */
export function BottomNav({ label, children }: BottomNavProps) {
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-borde bg-fondo/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-[8px]"
    >
      <ul className="mx-auto flex max-w-[480px] items-stretch justify-around px-1 pt-1.5 pb-[18px]">
        {children}
      </ul>
    </nav>
  )
}
