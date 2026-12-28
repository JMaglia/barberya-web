import { Link } from 'react-router'
import { IconoTijeras } from './iconos'

type LogoPanelProps = {
  /** Al tocarlo, además de ir a Inicio (ej. cerrar el menú). */
  onClick?: () => void
  /** Sin "Barbero" debajo (menú lateral). */
  soloLogo?: boolean
}

/** Logo del panel del barbero: lleva a Inicio. */
export function LogoPanel({ onClick, soloLogo = false }: LogoPanelProps) {
  return (
    <Link
      to="/panel"
      onClick={onClick}
      aria-label="Barber YA, ir a Inicio"
      className="flex items-center gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
    >
      <IconoTijeras size={28} strokeWidth={2} className="shrink-0 text-oro-texto" />
      <div>
        <p className="font-titulo text-[22px] leading-tight font-bold tracking-tight whitespace-nowrap">
          Barber <span className="text-oro-texto">YA</span>
        </p>
        {!soloLogo && <p className="text-[11px] leading-tight text-apagado">Barbero</p>}
      </div>
    </Link>
  )
}
