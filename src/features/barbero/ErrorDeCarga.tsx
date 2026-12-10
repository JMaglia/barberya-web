import { esApiError } from '../../api/errors'
import { Button } from '../../components/ui'
import { AvisoError } from './AvisoError'

const MENSAJE_GENERICO = 'No pudimos cargar los datos.'

/** Cuando falla una consulta: el `detail` del error y "Probá de nuevo". */
export function ErrorDeCarga({ error, onReintentar }: { error: unknown; onReintentar: () => void }) {
  return (
    <div className="flex flex-col gap-3">
      <AvisoError>{esApiError(error) ? error.detail : MENSAJE_GENERICO}</AvisoError>
      <Button variant="secondary" fullWidth onClick={onReintentar}>
        Probá de nuevo
      </Button>
    </div>
  )
}
