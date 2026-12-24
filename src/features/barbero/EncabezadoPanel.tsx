import { useRef, useState, type MouseEvent } from 'react'
import { useLocation } from 'react-router'
import { useAuth } from '../../auth/useAuth'
import { Avatar } from '../../components/ui'
import { IconoMenu } from './iconos'
import { LogoPanel } from './LogoPanel'
import { MenuPanel } from './MenuPanel'

const boton =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-full text-texto ' +
  'focus-visible:outline-2 focus-visible:outline-texto'

/** Encabezado de las pantallas principales del panel: menú, logo (a Inicio) y el avatar, que abre el mismo menú. */
export function EncabezadoPanel() {
  const { usuario } = useAuth()
  const { key } = useLocation()
  const nombre = [usuario?.nombre, usuario?.apellido].filter(Boolean).join(' ') || (usuario?.email ?? '')

  // Abierto en esta entrada del historial: al navegar (también con "atrás") cambia la key y se cierra solo.
  const [abiertoEn, setAbiertoEn] = useState<string | null>(null)
  const abierto = abiertoEn === key
  // El botón que lo abrió (las rayitas o el avatar): ahí vuelve el foco al cerrar.
  const origen = useRef<HTMLButtonElement>(null)

  function abrir(e: MouseEvent<HTMLButtonElement>) {
    origen.current = e.currentTarget
    setAbiertoEn(key)
  }

  return (
    <>
      {/* El diseño usa 14px a los costados; AppShell pone 20px. */}
      <header className="-mx-1.5 flex items-center justify-between pt-1.5 pb-1.5">
        {/* Los dos costados del mismo ancho, para que el logo quede centrado. */}
        <div className="flex w-[86px]">
          <button
            type="button"
            onClick={abrir}
            aria-label="Menú"
            aria-haspopup="dialog"
            aria-expanded={abierto}
            className={`${boton} hover:bg-neutro-bg`}
          >
            <IconoMenu size={24} />
          </button>
        </div>
        <LogoPanel />
        <div className="flex w-[86px] justify-end">
          {/* 44px para tocar; el margen deja el avatar (38px) contra el borde. */}
          <button
            type="button"
            onClick={abrir}
            aria-label={`Menú de ${nombre}`}
            aria-haspopup="dialog"
            aria-expanded={abierto}
            className={`${boton} -mr-[3px]`}
          >
            <Avatar name={nombre} size="sm" tone="barbero" className="size-[38px]!" />
          </button>
        </div>
      </header>
      <MenuPanel abierto={abierto} onCerrar={() => setAbiertoEn(null)} nombre={nombre} volverFocoA={origen} />
    </>
  )
}
