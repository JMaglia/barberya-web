import { useEffect, useState } from 'react'

/** La hora actual (ms), tomada al montar y renovada cada minuto. Para ocultar "Cancelar" si vence el plazo. */
export function useAhora(cadaMs = 60_000): number {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), cadaMs)
    return () => clearInterval(id)
  }, [cadaMs])
  return ahora
}
