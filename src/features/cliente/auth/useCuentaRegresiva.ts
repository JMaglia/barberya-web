import { useCallback, useEffect, useState } from 'react'
import type { ApiError } from '../../../api/errors'

/** Si un 429 llega sin Retry-After. */
const ESPERA_429_POR_DEFECTO = 60

/**
 * Cuenta regresiva en segundos (arranca en `inicialSegundos`). `esperar(s)` la arranca (ej. 30 s antes de reenviar el código) y `desdeError(e)` la
 * arranca desde el Retry-After de un 429. Mientras `activa` sea true, el botón va deshabilitado; `texto` es "m:ss".
 */
export function useCuentaRegresiva(inicialSegundos = 0) {
  const [restantes, setRestantes] = useState(inicialSegundos)

  useEffect(() => {
    if (restantes <= 0) return
    const id = setTimeout(() => setRestantes((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [restantes])

  const esperar = useCallback((segundos: number) => setRestantes(Math.max(0, Math.ceil(segundos))), [])

  /** Devuelve true si el error era un 429 (y arrancó la espera). */
  const desdeError = useCallback((error: ApiError) => {
    if (!error.esDemasiadosIntentos) return false
    setRestantes(error.retryAfterSegundos ?? ESPERA_429_POR_DEFECTO)
    return true
  }, [])

  const minutos = Math.floor(restantes / 60)
  const segundos = String(restantes % 60).padStart(2, '0')
  return { activa: restantes > 0, texto: `${minutos}:${segundos}`, esperar, desdeError }
}
