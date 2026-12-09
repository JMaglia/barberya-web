import { Navigate, Outlet, useLocation } from 'react-router'
import type { Rol } from '../api/types'
import { Cargando } from './RequireAuth'
import { rutaEntrar } from './rutaDeVuelta'
import { useAuth } from './useAuth'

/** Rutas que exigen un rol en la barbería (ej. DUENO para el panel). Logueado sin el rol, vuelve al inicio. */
export function RequireRol({ rol }: { rol: Rol }) {
  const { cargando, autenticado, rol: rolActual } = useAuth()
  const location = useLocation()
  if (cargando) return <Cargando />
  if (!autenticado) return <Navigate to={rutaEntrar(location.pathname + location.search)} replace />
  if (rolActual !== rol) return <Navigate to="/" replace />
  return <Outlet />
}
