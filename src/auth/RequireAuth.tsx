import { Navigate, Outlet, useLocation } from 'react-router'
import { Spinner } from '../components/ui'
import { rutaEntrar } from './rutaDeVuelta'
import { useAuth } from './useAuth'

export function Cargando() {
  return (
    <div className="flex justify-center p-10 text-apagado">
      <Spinner size={28} />
    </div>
  )
}

/** Rutas para cualquier usuario logueado. Sin sesión, manda a /entrar con la ruta de vuelta. */
export function RequireAuth() {
  const { cargando, autenticado } = useAuth()
  const location = useLocation()
  if (cargando) return <Cargando />
  if (!autenticado) return <Navigate to={rutaEntrar(location.pathname + location.search)} replace />
  return <Outlet />
}
