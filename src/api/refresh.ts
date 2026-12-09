import { apiUrl } from './config'
import { ApiError, MENSAJE_SIN_CONEXION, parseApiError } from './errors'
import { cerrarSesionLocal, setToken } from './tokenStore'
import type { TokenResponse } from './types'

export const LOCK_REFRESH = 'barberya-refresh'

let enCurso: Promise<string> | null = null

/**
 * Pide un access token nuevo con la cookie del refresh. Hay un solo refresh a la vez:
 * - en la pestaña: los que llegan mientras hay uno en curso esperan la misma promesa;
 * - entre pestañas: corre dentro de un Web Lock, así cada pestaña usa la cookie ya rotada por la anterior.
 *   Si dos pestañas mandaran la misma cookie, el backend lo toma como robo y revoca todas las sesiones.
 *
 * Si el backend lo rechaza, cierra la sesión local y lanza el ApiError (401).
 */
export function refrescarToken(): Promise<string> {
  enCurso ??= conLock(pedirRefresh).finally(() => {
    enCurso = null
  })
  return enCurso
}

function conLock<T>(fn: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined
  if (locks?.request) return locks.request(LOCK_REFRESH, () => fn())
  return fn()
}

async function pedirRefresh(): Promise<string> {
  let response: Response
  try {
    response = await fetch(apiUrl('/api/v1/auth/refresh'), {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })
  } catch {
    // Sin conexión no cerramos la sesión: la cookie sigue sirviendo cuando vuelva la red.
    throw new ApiError({ status: 0, title: 'Sin conexión', detail: MENSAJE_SIN_CONEXION })
  }
  if (!response.ok) {
    const error = await parseApiError(response)
    cerrarSesionLocal()
    throw error
  }
  const datos = (await response.json()) as TokenResponse
  setToken(datos.accessToken)
  return datos.accessToken
}
