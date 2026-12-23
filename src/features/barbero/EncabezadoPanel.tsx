import { Link } from 'react-router'
import { useAuth } from '../../auth/useAuth'
import { Avatar } from '../../components/ui'
import { IconoCampana, IconoMenu, IconoTijeras } from './iconos'

const boton =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-full text-texto ' +
  'focus-visible:outline-2 focus-visible:outline-texto'

/** Encabezado de las pantallas principales del panel: menú, logo, avisos y el avatar del barbero. */
export function EncabezadoPanel() {
  const { usuario } = useAuth()
  const nombre = [usuario?.nombre, usuario?.apellido].filter(Boolean).join(' ') || (usuario?.email ?? '')
  return (
    // El diseño usa 14px a los costados; AppShell pone 20px.
    <header className="-mx-1.5 flex items-center justify-between pt-1.5 pb-1.5">
      {/* Igual de ancho que el grupo de la derecha, para que el logo quede centrado. */}
      <div className="w-[86px]">
        <Link to="/panel/configuracion" aria-label="Menú" className={`${boton} hover:bg-neutro-bg`}>
          <IconoMenu size={24} />
        </Link>
      </div>
      <div className="flex items-center gap-2">
        <IconoTijeras size={28} strokeWidth={2} className="shrink-0 text-oro-texto" />
        <div>
          <p className="font-titulo text-[22px] leading-tight font-bold tracking-tight whitespace-nowrap">
            Barber <span className="text-oro-texto">YA</span>
          </p>
          <p className="text-[11px] leading-tight text-apagado">Barbero</p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        {/* Todavía no hay avisos en la API: se ve como en el diseño, pero sin acción ni punto. */}
        <button type="button" disabled aria-label="Avisos (próximamente)" className={boton}>
          <IconoCampana />
        </button>
        <Avatar name={nombre} size="sm" tone="barbero" className="size-[38px]!" />
      </div>
    </header>
  )
}
