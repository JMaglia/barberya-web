import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ICON_PROPS } from './icons'

type AppHeaderProps = {
  title: ReactNode
  /** Ruta a la que vuelve el botón atrás. */
  backTo?: string
  /** Alternativa a backTo, ej. () => navigate(-1). */
  onBack?: () => void
  /** Acciones a la derecha (botones de ícono). */
  actions?: ReactNode
}

const botonAtras =
  '-ml-2 inline-flex size-10 shrink-0 items-center justify-center rounded-full text-texto hover:bg-neutro-bg ' +
  'focus-visible:outline-2 focus-visible:outline-texto'

/** Encabezado de pantalla: botón atrás opcional, título y acciones. */
export function AppHeader({ title, backTo, onBack, actions }: AppHeaderProps) {
  const icono = <ChevronLeft {...ICON_PROPS} size={24} aria-hidden />
  return (
    <header className="flex min-h-14 items-center gap-2 pb-2">
      {backTo ? (
        <Link to={backTo} aria-label="Volver" className={botonAtras}>
          {icono}
        </Link>
      ) : onBack ? (
        <button type="button" onClick={onBack} aria-label="Volver" className={botonAtras}>
          {icono}
        </button>
      ) : null}
      <h1 className="min-w-0 flex-1 truncate text-[22px] leading-tight font-bold">{title}</h1>
      {actions && <div className="flex items-center gap-1">{actions}</div>}
    </header>
  )
}
