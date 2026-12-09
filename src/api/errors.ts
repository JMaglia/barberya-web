import type { ProblemDetail } from './types'

export const MENSAJE_RESERVAS_SUSPENDIDAS = 'Esta barbería no está tomando reservas online'
const MENSAJE_GENERICO = 'Algo salió mal. Probá de nuevo en un rato.'
export const MENSAJE_SIN_CONEXION = 'No pudimos conectarnos. Revisá tu conexión e intentá de nuevo.'

/** Error de la API ya interpretado. `status` 0 = no hubo respuesta (sin conexión). */
export class ApiError extends Error {
  readonly status: number
  readonly title: string
  readonly detail: string
  readonly codigo?: string
  /** Errores por campo, para marcar el formulario. En listas las claves vienen como `[i].campo`. */
  readonly errores: Record<string, string>
  /** Solo en 429: segundos a esperar, del header Retry-After. */
  readonly retryAfterSegundos?: number

  constructor(datos: {
    status: number
    title?: string
    detail?: string
    codigo?: string
    errores?: Record<string, string>
    retryAfterSegundos?: number
  }) {
    const detail = datos.detail || MENSAJE_GENERICO
    super(detail)
    this.name = 'ApiError'
    this.status = datos.status
    this.title = datos.title || 'Error'
    this.detail = detail
    this.codigo = datos.codigo
    this.errores = datos.errores ?? {}
    this.retryAfterSegundos = datos.retryAfterSegundos
  }

  get esSuscripcionVencida(): boolean {
    return this.status === 402 && this.codigo === 'SUSCRIPCION_VENCIDA'
  }

  get esReservasSuspendidas(): boolean {
    return this.status === 402 && this.codigo === 'RESERVAS_SUSPENDIDAS'
  }

  get esDemasiadosIntentos(): boolean {
    return this.status === 429
  }
}

export function esApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

/** Convierte una respuesta de error (ProblemDetail o lo que venga) en un ApiError. */
export async function parseApiError(response: Response): Promise<ApiError> {
  let problema: ProblemDetail = {}
  try {
    const texto = await response.text()
    if (texto) {
      const json: unknown = JSON.parse(texto)
      if (json && typeof json === 'object') problema = json as ProblemDetail
    }
  } catch {
    // Cuerpo vacío o que no es JSON (ej. un 502 del proxy): queda el mensaje genérico.
  }
  return new ApiError({
    status: response.status,
    title: problema.title,
    detail: problema.detail,
    codigo: problema.codigo,
    errores: problema.errores,
    retryAfterSegundos:
      response.status === 429 ? leerRetryAfter(response.headers.get('Retry-After')) : undefined,
  })
}

/** Retry-After puede venir en segundos (lo que manda el backend) o como fecha HTTP. */
function leerRetryAfter(valor: string | null): number | undefined {
  if (!valor) return undefined
  const segundos = Number(valor)
  if (Number.isFinite(segundos)) return Math.max(0, Math.ceil(segundos))
  const fecha = Date.parse(valor)
  if (Number.isNaN(fecha)) return undefined
  return Math.max(0, Math.ceil((fecha - Date.now()) / 1000))
}
