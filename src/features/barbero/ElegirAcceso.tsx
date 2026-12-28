import { ChevronRight, Scissors, UserRound, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { PantallaAcceso } from '../../components/compartidos/PantallaAcceso'
import { ICON_PROPS } from '../../components/ui'
import { linkTexto } from '../../lib/estilos'
import { conVolver, RUTA_CREAR_BARBERIA } from './rutaSegunRol'

/**
 * Paso previo de /entrar cuando no se sabe quién entra (ej. "Ingresar" de la landing): el cliente va a su login
 * (Google o código por mail) y el barbero al de mail y contraseña.
 */
export function ElegirAcceso() {
  return (
    <PantallaAcceso titulo="¿Cómo querés entrar?">
      <div className="flex flex-col gap-3">
        <Opcion
          to={conVolver('/ingresar', '/mis-turnos')}
          Icono={UserRound}
          titulo="Soy cliente"
          texto="Sacá turno y mirá los que ya tenés."
        />
        <Opcion
          to={conVolver('/entrar', RUTA_CREAR_BARBERIA)}
          Icono={Scissors}
          titulo="Soy barbero"
          texto="Tu agenda, tus clientes y tus números."
        />
      </div>
      <p className="text-center text-[15px]">
        <span className="text-apagado">¿Tu barbería todavía no está?</span>{' '}
        <Link to={conVolver('/registro', RUTA_CREAR_BARBERIA)} className={linkTexto}>
          Creala gratis
        </Link>
      </p>
    </PantallaAcceso>
  )
}

type OpcionProps = { to: string; Icono: LucideIcon; titulo: string; texto: string }

function Opcion({ to, Icono, titulo, texto }: OpcionProps) {
  return (
    <Link
      to={to}
      className="flex items-center gap-4 rounded-tarjeta border border-borde bg-superficie p-5 transition hover:border-borde-fuerte focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
    >
      <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-neutro-bg">
        <Icono {...ICON_PROPS} size={22} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-titulo text-lg font-bold">{titulo}</span>
        <span className="block text-sm text-apagado">{texto}</span>
      </span>
      <ChevronRight {...ICON_PROPS} aria-hidden className="shrink-0 text-apagado" />
    </Link>
  )
}
