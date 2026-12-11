import { rutaDeVueltaSegura } from '../../../auth/rutaDeVuelta'
import { SLUG_FORMATO } from '../../../lib/slug'
import { esSlugReservado } from '../../../routes/slugsReservados'

/** Primer tramo de `volver` si parece el link de una barbería (ej. /barberia-lucas/reservar → barberia-lucas). */
export function slugDeVolver(volver: string | null): string | null {
  const ruta = rutaDeVueltaSegura(volver)
  const primero = ruta?.split(/[/?#]/)[1]
  if (!primero || !SLUG_FORMATO.test(primero) || esSlugReservado(primero)) return null
  return primero
}
