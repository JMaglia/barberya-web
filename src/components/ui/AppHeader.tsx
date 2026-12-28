import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cx } from './cx'
import { ICON_PROPS } from './icons'

type AppHeaderProps = {
  title: ReactNode
  /** Clases del título (ej. más grande en compu). */
  titleClassName?: string
  /** Línea chica debajo del título. */
  subtitle?: ReactNode
  /** Ruta a la que vuelve el botón atrás. */
  backTo?: string
  /** Alternativa a backTo, ej. () => navigate(-1). */
  onBack?: () => void
  /** Botón atrás de 44px con borde (pantallas internas del panel). */
  backBordered?: boolean
  /** Acciones a la derecha (botones de ícono). */
  actions?: ReactNode
}

const botonAtras =
  'inline-flex shrink-0 items-center justify-center rounded-full text-texto hover:bg-neutro-bg ' +
  'focus-visible:outline-2 focus-visible:outline-texto'

/** Encabezado de pantalla: botón atrás opcional, título (con bajada opcional) y acciones. */
export function AppHeader({
  title,
  titleClassName,
  subtitle,
  backTo,
  onBack,
  backBordered = false,
  actions,
}: AppHeaderProps) {
  const icono = <ChevronLeft {...ICON_PROPS} size={backBordered ? 20 : 24} aria-hidden />
  const claseAtras = cx(
    botonAtras,
    backBordered ? 'mr-1 size-11 border border-borde-fuerte' : '-ml-2 size-10',
  )
  return (
    <header className="flex min-h-14 items-center gap-2 pb-2">
      {backTo ? (
        <Link to={backTo} aria-label="Volver" className={claseAtras}>
          {icono}
        </Link>
      ) : onBack ? (
        <button type="button" onClick={onBack} aria-label="Volver" className={claseAtras}>
          {icono}
        </button>
      ) : null}
      <div className="min-w-0 flex-1">
        <h1 className={cx('truncate text-[22px] leading-tight font-bold', titleClassName)}>{title}</h1>
        {subtitle && <p className="text-xs text-apagado">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-1">{actions}</div>}
    </header>
  )
}
