import type { MeResponse } from '../../api/types'
import { rutaDeVueltaSegura } from '../../auth/rutaDeVuelta'

export const RUTA_CREAR_BARBERIA = '/panel/crear-barberia'

/** /entrar directo al mail y contraseña, sin preguntar antes si es cliente o barbero (ej. al cambiar la contraseña). */
export const RUTA_ENTRAR_CON_MAIL = '/entrar?con=mail'

/**
 * A dónde va alguien después de entrar. /me no distingue a un cliente de un barbero que todavía no creó su
 * barbería (los dos vienen sin rol ni barbería), así que eso lo decide la entrada: la del barbero trae
 * ?volver=/panel/crear-barberia.
 * - DUENO con barbería → `volver` o el inicio del panel.
 * - El resto (cliente, barbero sin barbería, empleado) → `volver` o mis turnos.
 */
export function rutaSegunRol(me: MeResponse, volver: string | null): string {
  const destino = rutaDeVueltaSegura(volver)
  if (me.rol === 'DUENO' && me.barberiaId != null) {
    // Ya tiene barbería: no tiene sentido volver a crearla.
    return destino && destino !== RUTA_CREAR_BARBERIA ? destino : '/panel'
  }
  return destino ?? '/mis-turnos'
}

/** Arma un link conservando el ?volver (ej. de Ingresar a Crear cuenta). */
export function conVolver(ruta: string, volver: string | null): string {
  const destino = rutaDeVueltaSegura(volver)
  return destino ? `${ruta}?volver=${encodeURIComponent(destino)}` : ruta
}
