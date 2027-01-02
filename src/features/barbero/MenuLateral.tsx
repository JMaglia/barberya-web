import { Link, useLocation } from 'react-router'
import { useAuth } from '../../auth/useAuth'
import { Avatar, cx, Label } from '../../components/ui'
import { useEsCompu } from '../../lib/compu'
import { useBarberia, useSuscripcion } from './consultas'
import { LogoPanel } from './LogoPanel'
import { nombreDelBarbero } from './nombreDelBarbero'
import {
  SECCION_AJUSTES,
  SECCION_HISTORIA,
  SECCIONES_NEGOCIO,
  SECCIONES_PRINCIPALES,
  seccionDe,
  type Seccion,
} from './secciones'
import { estaVencida, RUTA_PLAN } from './suscripcion'

/**
 * Nombre de la barbería. En el celular el menú está oculto pero montado: ahí no pide nada, solo lee la caché.
 *
 * En Mi plan y Elegir plan espera a la suscripción (que esas pantallas ya piden): con ella vencida, /barberia da 402 y
 * mandaría de vuelta a Mi plan, sin dejar elegir uno.
 */
function useNombreBarberia(seccion: string | undefined) {
  const compu = useEsCompu()
  const suscripcion = useSuscripcion({ pedir: false }).data
  const puede = seccion !== RUTA_PLAN || (suscripcion !== undefined && !estaVencida(suscripcion))
  return useBarberia({ pedir: compu && puede }).data?.nombre
}

/** Menú fijo del panel en compu: todas las secciones, y el barbero con su barbería abajo. */
export function MenuLateral() {
  const { pathname } = useLocation()
  const { usuario } = useAuth()
  const activa = seccionDe(pathname)
  const nombre = nombreDelBarbero(usuario)
  const barberia = useNombreBarberia(activa)

  const item = (seccion: Seccion) => (
    <ItemMenu key={seccion.to} seccion={seccion} activo={seccion.to === activa} />
  )

  return (
    <nav
      aria-label="Menú del panel"
      className={cx(
        'sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col overflow-y-auto overscroll-contain lg:flex',
        'border-r border-borde bg-superficie px-4 pt-5 pb-4 baja:pt-4 baja:pb-3',
        // Si ni así entra, una barra fina con los colores del tema.
        '[scrollbar-color:var(--borde-fuerte)_transparent] [scrollbar-width:thin]',
      )}
    >
      <div className="mb-5 pl-2.5 baja:mb-3">
        <LogoPanel soloLogo />
      </div>
      <ul className="flex flex-col gap-1 baja:gap-0.5">{SECCIONES_PRINCIPALES.map(item)}</ul>
      <Label as="h2" className="mt-6 mb-2 pl-3 baja:mt-4 baja:mb-1.5">
        Mi negocio
      </Label>
      <ul className="flex flex-col gap-1 baja:gap-0.5">
        {[...SECCIONES_NEGOCIO, SECCION_HISTORIA].map(item)}
      </ul>
      <ul className="mt-auto pt-6 baja:pt-3">{item(SECCION_AJUSTES)}</ul>
      <div className="mt-3 flex items-center gap-3 border-t border-borde px-2.5 pt-3.5 baja:mt-2 baja:pt-2.5">
        {/* El nombre va escrito al lado. */}
        <span aria-hidden className="inline-flex">
          <Avatar name={nombre} size="sm" tone="barbero" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold">{nombre}</span>
          {barberia && <span className="truncate text-xs text-apagado">{barberia}</span>}
        </span>
      </div>
    </nav>
  )
}

function ItemMenu({ seccion: { to, texto, Icono }, activo }: { seccion: Seccion; activo: boolean }) {
  return (
    <li>
      <Link
        to={to}
        aria-current={activo ? 'page' : undefined}
        className={cx(
          'flex min-h-11 items-center gap-3 rounded-swatch px-3 text-[15px] leading-tight transition hover:bg-neutro-bg baja:min-h-10',
          'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-texto',
          activo ? 'bg-neutro-bg font-semibold text-oro-texto' : 'text-texto-suave',
        )}
      >
        <span aria-hidden className="shrink-0">
          <Icono size={20} strokeWidth={1.8} />
        </span>
        {texto}
      </Link>
    </li>
  )
}
