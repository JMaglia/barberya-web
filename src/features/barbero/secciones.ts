import { Clock, CreditCard, ImageUp, Tag, Truck, Wallet, type LucideIcon } from 'lucide-react'
import type { ComponentType } from 'react'
import {
  IconoAgenda,
  IconoAjustes,
  IconoClientes,
  IconoEstadisticas,
  IconoGastos,
  IconoInicio,
  type IconoProps,
} from './iconos'
import { RUTA_PROVEEDORES } from './proveedores'
import { RUTA_PLAN } from './suscripcion'

// Secciones del panel: la única lista, para la barra de abajo, el menú del celular y el menú lateral de compu.

export type Seccion = {
  to: string
  texto: string
  Icono: ComponentType<IconoProps>
}

/** Las de "Mi negocio". En el menú del celular (MenuPanel), algunas tienen otro texto u otro ícono. */
type SeccionNegocio = Seccion & { enMenu: { texto?: string; icono: LucideIcon } }

export const SECCIONES_PRINCIPALES: Seccion[] = [
  { to: '/panel', texto: 'Inicio', Icono: IconoInicio },
  { to: '/panel/agenda', texto: 'Agenda', Icono: IconoAgenda },
  { to: '/panel/clientes', texto: 'Clientes', Icono: IconoClientes },
  { to: '/panel/estadisticas', texto: 'Estadísticas', Icono: IconoEstadisticas },
]

export const RUTA_SERVICIOS = '/panel/servicios'

export const SECCIONES_NEGOCIO: SeccionNegocio[] = [
  { to: '/panel/gastos', texto: 'Gastos', Icono: IconoGastos, enMenu: { icono: Wallet } },
  { to: RUTA_PROVEEDORES, texto: 'Proveedores', Icono: Truck, enMenu: { icono: Truck } },
  { to: RUTA_SERVICIOS, texto: 'Servicios y precios', Icono: Tag, enMenu: { icono: Tag } },
  {
    to: '/panel/horarios',
    texto: 'Horarios',
    Icono: Clock,
    enMenu: { texto: 'Horarios y días bloqueados', icono: Clock },
  },
  { to: RUTA_PLAN, texto: 'Plan y pagos', Icono: CreditCard, enMenu: { icono: CreditCard } },
]

/** Cierra "Mi negocio" en el menú lateral; en el del celular va en su propia tarjeta. */
export const SECCION_HISTORIA = {
  to: '/panel/historia',
  texto: 'Subir historia con turnos',
  Icono: ImageUp,
}

export const SECCION_AJUSTES: Seccion = { to: '/panel/configuracion', texto: 'Ajustes', Icono: IconoAjustes }

const TODAS: Seccion[] = [...SECCIONES_PRINCIPALES, ...SECCIONES_NEGOCIO, SECCION_HISTORIA, SECCION_AJUSTES]

/**
 * La ruta de la sección a la que pertenece una pantalla, también las internas: la más larga que la contenga (así
 * Proveedores, que cuelga de /panel/configuracion, no marca Ajustes). Inicio, solo con la ruta exacta.
 */
export function seccionDe(pathname: string): string | undefined {
  const ruta = pathname.replace(/\/+$/, '')
  // Compartir se abre desde Ajustes, pero su ruta no cuelga de ahí.
  if (ruta === '/panel/compartir') return SECCION_AJUSTES.to
  return TODAS.filter(({ to }) => ruta === to || (to !== '/panel' && ruta.startsWith(`${to}/`)))
    .map(({ to }) => to)
    .sort((a, b) => b.length - a.length)[0]
}
