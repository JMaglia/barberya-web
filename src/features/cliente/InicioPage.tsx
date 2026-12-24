import { useEffect } from 'react'
import { Placeholder } from '../../routes/Placeholder'

/**
 * En producción la raíz es la landing (public/landing, ver public/_redirects). Acá se llega solo navegando dentro
 * de la app (logo, cerrar sesión), así que se sale del SPA para mostrarla. En desarrollo queda esta pantalla.
 */
export function InicioPage() {
  useEffect(() => {
    if (import.meta.env.PROD) window.location.replace('/landing/')
  }, [])

  return (
    <Placeholder titulo="BarberYA">
      <p className="text-texto-suave">Turnos online para tu barbería.</p>
    </Placeholder>
  )
}
