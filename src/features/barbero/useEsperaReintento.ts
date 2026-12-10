import { useCallback, useEffect, useState } from 'react'
import type { ApiError } from '../../api/errors'

/**
 * Cuenta regresiva para un 429 (DEMASIADOS_INTENTOS): con `iniciar(error)` arranca desde Retry-After y, mientras
 * `esperando` sea true, el botón de enviar va deshabilitado. `texto` es "m:ss" para mostrar.
 */
export function useEsperaReintento() {
  const [restantes, setRestantes] = useState(0)

  useEffect(() => {
    if (restantes <= 0) return
    const id = setTimeout(() => setRestantes((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [restantes])

  /** Devuelve true si el error era un 429 (y arrancó la espera). */
  const iniciar = useCallback((error: ApiError) => {
    if (!error.esDemasiadosIntentos) return false
    setRestantes(error.retryAfterSegundos ?? 60)
    return true
  }, [])

  const minutos = Math.floor(restantes / 60)
  const segundos = String(restantes % 60).padStart(2, '0')
  return { esperando: restantes > 0, texto: `${minutos}:${segundos}`, iniciar }
}
