import { rutaDeVueltaSegura } from '../../../auth/rutaDeVuelta'
import { esSlugReservado } from '../../../routes/slugsReservados'
import { SLUG_FORMATO } from '../../barbero/slugDesdeNombre'

/** Primer tramo de `volver` si parece el link de una barbería (ej. /barberia-lucas/reservar → barberia-lucas). */
export function slugDeVolver(volver: string | null): string | null {
  const ruta = rutaDeVueltaSegura(volver)
  const primero = ruta?.split(/[/?#]/)[1]
  if (!primero || !SLUG_FORMATO.test(primero) || esSlugReservado(primero)) return null
  return primero
}
