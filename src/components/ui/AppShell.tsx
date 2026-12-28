import type { ReactNode } from 'react'
import { cx } from './cx'

type AppShellProps = {
  /**
   * `app` (por defecto): ocupa toda la pantalla. `panel`: como `app` en el celular; desde lg va al lado del menú
   * lateral, sin tope de ancho (lo pone cada pantalla) y con 36px de margen. `page`: va debajo del encabezado del
   * cliente y ocupa el alto que queda; desde lg, 1040px de contenido.
   */
  variant?: 'app' | 'panel' | 'page'
  /** Normalmente un <AppHeader />. */
  header?: ReactNode
  /** Normalmente un <BottomNav /> con las pestañas de la sección. */
  bottomNav?: ReactNode
  className?: string
  children: ReactNode
}

const app = 'min-h-dvh max-w-[480px] pt-[max(12px,env(safe-area-inset-top))]'

const variants = {
  app,
  // lg:pb-9 también le saca el lugar de la barra de abajo, que en compu no está.
  panel: `${app} lg:mx-0 lg:min-w-0 lg:max-w-none lg:flex-1 lg:px-9 lg:pt-7 lg:pb-9`,
  page:
    'flex-1 max-w-[480px] pt-3 lg:max-w-[1088px] ' +
    'lg:pr-[max(24px,env(safe-area-inset-right))] lg:pl-[max(24px,env(safe-area-inset-left))]',
}

/**
 * Estructura mobile-first: columna de hasta 480px centrada, padding de 20px y márgenes seguros (notch, barra
 * del sistema). En compu se ensanchan `panel` y `page`. Si hay barra inferior, deja lugar abajo para que no tape el contenido.
 */
export function AppShell({ variant = 'app', header, bottomNav, className, children }: AppShellProps) {
  return (
    <div
      className={cx(
        'mx-auto flex w-full flex-col',
        variants[variant],
        'pr-[max(20px,env(safe-area-inset-right))] pl-[max(20px,env(safe-area-inset-left))]',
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
