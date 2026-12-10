import type { MeResponse } from '../api/types'

/** Solo paths internos: evita que `?volver=https://otro.sitio` sirva para redirigir afuera. */
export function rutaDeVueltaSegura(volver: string | null): string | null {
  if (!volver || !volver.startsWith('/') || volver.startsWith('//') || volver.startsWith('/\\')) return null
  return volver
}

/** Agrega `?volver=` a una ruta si `volver` es interna; si no, la deja sola. */
function conVolverSeguro(ruta: string, volver: string | null): string {
  const destino = rutaDeVueltaSegura(volver)
  return destino ? `${ruta}?volver=${encodeURIComponent(destino)}` : ruta
}

/** Login del barbero (mail y contraseña). */
export function rutaEntrar(volver: string): string {
  return `/entrar?volver=${encodeURIComponent(volver)}`
}

/** Login del cliente (código por mail o Google). Después vuelve a `volver`. */
export function rutaIngresar(volver: string | null): string {
  return conVolverSeguro('/ingresar', volver)
}

/** Pide nombre y celular antes de seguir a `volver`. */
export function rutaCompletarPerfil(volver: string | null): string {
  return conVolverSeguro('/completar-perfil', volver)
}

/**
 * A dónde va el cliente después de ingresar: a `volver` (o al inicio) si ya tiene nombre y celular; si no, a
 * completar el perfil, que después lo manda a `volver`.
 */
export function destinoTrasIngreso(me: MeResponse, volver: string | null): string {
  if (!me.perfilCompleto) return rutaCompletarPerfil(volver)
  return rutaDeVueltaSegura(volver) ?? '/'
}
