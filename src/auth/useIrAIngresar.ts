import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { rutaCompletarPerfil, rutaIngresar } from './rutaDeVuelta'
import { useAuth } from './useAuth'

/**
 * Para acciones que necesitan un cliente listo para reservar (ej. "Confirmar turno"). Devuelve `exigirCliente()`:
 * si hay sesión y perfil completo devuelve true; si no, manda a /ingresar o /completar-perfil (volviendo a la ruta
 * actual, con su query) y devuelve false.
 *
 *   const exigirCliente = useIrAIngresar()
 *   function confirmar() { if (!exigirCliente()) return; ...reservar }
 */
export function useIrAIngresar() {
  const { autenticado, perfilCompleto } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  return useCallback(() => {
    const actual = location.pathname + location.search
    if (!autenticado) {
      navigate(rutaIngresar(actual))
      return false
    }
    if (!perfilCompleto) {
      navigate(rutaCompletarPerfil(actual))
      return false
    }
    return true
  }, [autenticado, perfilCompleto, navigate, location.pathname, location.search])
}
