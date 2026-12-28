import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../../auth/useAuth'
import { IconoTijeras } from '../../barbero/iconos'
import { AvatarCliente } from '../reserva/AvatarCliente'

/** Encabezado de Mis turnos: logo, avatar (a Mi cuenta), saludo y un título que cambia según el caso. */
export function EncabezadoMisTurnos({ titulo }: { titulo: ReactNode }) {
  const { usuario, rol } = useAuth()
  // Google puede mandar nombre y apellido juntos: para saludar alcanza con el primero.
  const nombre = usuario?.nombre?.trim().split(/\s+/)[0]

  return (
    <header className="flex flex-col gap-4 pt-2 pb-5">
      {/* Tijera de fondo, apenas visible. Va detrás de todo: AppShell la recorta y aísla (ver MisTurnosPage). */}
      <IconoTijeras
        size={190}
        strokeWidth={0.8}
        className="pointer-events-none absolute top-14 -right-12 -z-10 min-[520px]:right-0 -rotate-24 text-oro opacity-10"
      />
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 font-titulo text-xl font-bold tracking-tight">
          <IconoTijeras size={24} strokeWidth={2} className="shrink-0 text-oro-texto" />
          <span>
            Barber <span className="text-oro-texto">YA</span>
          </span>
        </p>
        <div className="flex items-center gap-4">
          {rol === 'DUENO' && (
            <Link to="/panel" className="py-2 text-sm font-semibold">
              Panel
            </Link>
          )}
          <AvatarCliente to="/mi-cuenta" label="Mi cuenta" />
        </div>
      </div>
      <div>
        {nombre && <p className="text-[15px] text-apagado">Hola, {nombre}</p>}
        <h1 className="mt-1 max-w-[300px] text-titulo text-balance">{titulo}</h1>
      </div>
    </header>
  )
}
