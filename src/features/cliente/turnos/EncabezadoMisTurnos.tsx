import type { ReactNode } from 'react'
import { useAuth } from '../../../auth/useAuth'

/** Arriba de Mis turnos: el saludo y un título que cambia según el caso. */
export function EncabezadoMisTurnos({ titulo }: { titulo: ReactNode }) {
  const { usuario } = useAuth()
  // Google puede mandar nombre y apellido juntos: para saludar alcanza con el primero.
  const nombre = usuario?.nombre?.trim().split(/\s+/)[0]

  return (
    <header className="pb-5">
      {nombre && <p className="text-[15px] text-apagado">Hola, {nombre}</p>}
      <h1 className="mt-1 max-w-[300px] text-titulo text-balance">{titulo}</h1>
    </header>
  )
}
