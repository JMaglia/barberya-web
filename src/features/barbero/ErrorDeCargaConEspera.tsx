import { useEffect } from 'react'
import { esApiError } from '../../api/errors'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { Button } from '../../components/ui'
import { useEsperaReintento } from '../../lib/useEsperaReintento'

/**
 * ErrorDeCarga de una consulta. Con un 429, "Probá de nuevo" queda deshabilitado mientras dura Retry-After
 * (useEsperaReintento).
 */
export function ErrorDeCargaConEspera({ error, onReintentar }: { error: unknown; onReintentar: () => void }) {
  const { esperando, texto, iniciar } = useEsperaReintento()

  useEffect(() => {
    if (esApiError(error)) iniciar(error)
  }, [error, iniciar])

  if (!esperando || !esApiError(error)) return <ErrorDeCarga error={error} onReintentar={onReintentar} />
  return (
    <div className="flex flex-col gap-3">
      <AvisoError>{error.detail}</AvisoError>
      <Button variant="secondary" fullWidth disabled>
        Probá de nuevo en {texto}
      </Button>
    </div>
  )
}
