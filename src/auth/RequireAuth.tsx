import { Navigate, Outlet, useLocation } from 'react-router'
import { rutaEntrar } from './rutaDeVuelta'
import { useAuth } from './useAuth'

export function Cargando() {
  return <p className="p-6 text-texto-secundario">Cargando…</p>
}

/** Rutas para cualquier usuario logueado. Sin sesión, manda a /entrar con la ruta de vuelta. */
export function RequireAuth() {
  const { cargando, autenticado } = useAuth()
  const location = useLocation()
  if (cargando) return <Cargando />
  if (!autenticado) return <Navigate to={rutaEntrar(location.pathname + location.search)} replace />
  return <Outlet />
}
