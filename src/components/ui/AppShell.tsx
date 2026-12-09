import type { ReactNode } from 'react'
import { cx } from './cx'

type AppShellProps = {
  /** Normalmente un <AppHeader />. */
  header?: ReactNode
  /** Normalmente un <BottomNav /> con las pestañas de la sección. */
  bottomNav?: ReactNode
  className?: string
  children: ReactNode
}

/**
 * Estructura mobile-first: columna de hasta 480px centrada, padding de 20px y márgenes seguros (notch, barra
 * del sistema). Si hay barra inferior, deja lugar abajo para que no tape el contenido.
 */
export function AppShell({ header, bottomNav, className, children }: AppShellProps) {
  return (
    <div
      className={cx(
        'mx-auto flex min-h-dvh w-full max-w-[480px] flex-col',
        'pt-[max(12px,env(safe-area-inset-top))] pr-[max(20px,env(safe-area-inset-right))] pl-[max(20px,env(safe-area-inset-left))]',
        bottomNav
          ? 'pb-[calc(88px+env(safe-area-inset-bottom))]'
          : 'pb-[max(24px,env(safe-area-inset-bottom))]',
        className,
      )}
    >
      {header}
      <div className="flex flex-1 flex-col">{children}</div>
      {bottomNav}
    </div>
  )
}
