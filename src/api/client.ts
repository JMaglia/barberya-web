import { apiUrl } from './config'
import { ApiError, MENSAJE_SIN_CONEXION, parseApiError } from './errors'
import { refrescarToken } from './refresh'
import { cerrarSesionLocal, getToken } from './tokenStore'

export interface OpcionesPedido {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  /** Se manda como JSON. */
  body?: unknown
  /** `false` para endpoints públicos o de auth: no manda el token ni refresca ante un 401. Por defecto `true`. */
  auth?: boolean
  signal?: AbortSignal
  headers?: Record<string, string>
}

let alVencerSuscripcion: (() => void) | null = null

/** Lo registra el router para mandar al barbero a /panel/plan ante un 402 SUSCRIPCION_VENCIDA. */
export function setManejadorSuscripcionVencida(manejador: (() => void) | null): void {
  alVencerSuscripcion = manejador
}

/**
 * Todo pedido a la API pasa por acá. Agrega el token, refresca una sola vez ante un 401 y convierte los errores en
 * ApiError. Devuelve el JSON de la respuesta (o undefined si viene vacía).
 */
export async function apiFetch<T>(path: string, opciones: OpcionesPedido = {}): Promise<T> {
  const response = await pedir(path, opciones)
  if (response.status === 204) return undefined as T
  const texto = await response.text()
  return (texto ? JSON.parse(texto) : undefined) as T
}

/** Como apiFetch, pero devuelve el cuerpo como Blob (ej. el .ics de un turno). Mismo token, refresh y errores. */
export async function apiBlob(path: string, opciones: OpcionesPedido = {}): Promise<Blob> {
  const response = await pedir(path, { ...opciones, headers: { Accept: '*/*', ...opciones.headers } })
  return response.blob()
}

/** Manda el pedido con el token, refresca una vez ante un 401 y lanza ApiError si la respuesta no es ok. */
async function pedir(path: string, opciones: OpcionesPedido): Promise<Response> {
  const auth = opciones.auth ?? true
  const tokenUsado = auth ? getToken() : null
  let response = await enviar(path, opciones, tokenUsado)

  if (response.status === 401 && auth) {
    const actual = getToken()
    // Si otro pedido ya refrescó mientras este viajaba, reintentamos directo con el token nuevo.
    const tokenNuevo = actual && actual !== tokenUsado ? actual : await refrescarToken()
    response = await enviar(path, opciones, tokenNuevo)
    if (response.status === 401) {
      const error = await parseApiError(response)
      cerrarSesionLocal()
      throw error
    }
  }

  if (!response.ok) {
    const error = await parseApiError(response)
    if (error.esSuscripcionVencida) alVencerSuscripcion?.()
    throw error
  }
  return response
}

async function enviar(path: string, opciones: OpcionesPedido, token: string | null): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json', ...opciones.headers }
  if (opciones.body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  try {
    return await fetch(apiUrl(path), {
      method: opciones.method ?? 'GET',
      credentials: 'include',
      headers,
      body: opciones.body !== undefined ? JSON.stringify(opciones.body) : undefined,
      signal: opciones.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError({ status: 0, title: 'Sin conexión', detail: MENSAJE_SIN_CONEXION })
  }
}

type SinMetodo = Omit<OpcionesPedido, 'method' | 'body'>

export const api = {
  get: <T>(path: string, opciones?: SinMetodo) => apiFetch<T>(path, { ...opciones, method: 'GET' }),
  post: <T>(path: string, body?: unknown, opciones?: SinMetodo) =>
    apiFetch<T>(path, { ...opciones, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, opciones?: SinMetodo) =>
    apiFetch<T>(path, { ...opciones, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, opciones?: SinMetodo) =>
    apiFetch<T>(path, { ...opciones, method: 'PATCH', body }),
  delete: <T>(path: string, opciones?: SinMetodo) => apiFetch<T>(path, { ...opciones, method: 'DELETE' }),
  /** GET de un archivo (no JSON). */
  blob: (path: string, opciones?: SinMetodo) => apiBlob(path, { ...opciones, method: 'GET' }),
}
