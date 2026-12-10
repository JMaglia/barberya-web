import { Navigate, Outlet, useLocation } from 'react-router'
import { Cargando } from './RequireAuth'
import { rutaCompletarPerfil, rutaIngresar } from './rutaDeVuelta'
import { useAuth } from './useAuth'

/**
 * Rutas del cliente que necesitan sesión y perfil completo (nombre y celular). Sin sesión manda a /ingresar;
 * sin perfil, a /completar-perfil. En los dos casos vuelve después a la ruta actual.
 * Cualquier usuario puede ser cliente (un DUENO también saca turnos en otras barberías), así que no mira el rol.
 */
export function RequireCliente() {
  const { cargando, autenticado, perfilCompleto } = useAuth()
  const location = useLocation()
  const actual = location.pathname + location.search
  if (cargando) return <Cargando />
  if (!autenticado) return <Navigate to={rutaIngresar(actual)} replace />
  if (!perfilCompleto) return <Navigate to={rutaCompletarPerfil(actual)} replace />
  return <Outlet />
}
