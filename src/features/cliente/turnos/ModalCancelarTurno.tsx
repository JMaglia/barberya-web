import { esApiError } from '../../../api/errors'
import type { TurnoClienteResponse } from '../../../api/types'
import { AvisoError } from '../../../components/compartidos/AvisoError'
import { Button, Modal, useToast } from '../../../components/ui'
import { useCancelarTurno } from '../consultas'
import { textoTurnoLargo } from '../reserva/fechas'
import { CLASE_AVISO } from './estilos'

type ModalCancelarTurnoProps = {
  /** null: cerrado. */
  turno: TurnoClienteResponse | null
  onClose: () => void
  onCancelado?: (turno: TurnoClienteResponse) => void
}

/**
 * Confirmación para cancelar un turno. El botón de confirmar no es dorado (el dorado es para avanzar, no para
 * deshacer). Si el backend lo rechaza (FUERA_DE_PLAZO, NO_CANCELABLE), muestra el `detail` adentro.
 */
export function ModalCancelarTurno({ turno, onClose, onCancelado }: ModalCancelarTurnoProps) {
  const cancelar = useCancelarTurno()
  const { toast } = useToast()

  function cerrar() {
    cancelar.reset()
    onClose()
  }

  function confirmar() {
    if (!turno) return
    cancelar.mutate(turno.id, {
      onSuccess: (cancelado) => {
        toast({ tipo: 'exito', mensaje: 'Cancelaste el turno' })
        cancelar.reset()
        onClose()
        onCancelado?.(cancelado)
      },
    })
  }

  const error = cancelar.error
    ? esApiError(cancelar.error)
      ? cancelar.error.detail
      : 'No pudimos cancelar el turno. Probá de nuevo.'
    : null

  return (
    <Modal
      open={turno !== null}
      onClose={cerrar}
      title="¿Cancelar el turno?"
      footer={
        <>
          <Button variant="ghost" onClick={cerrar}>
            Volver
          </Button>
          <Button
            variant="secondary"
            className={CLASE_AVISO}
            loading={cancelar.isPending}
            onClick={confirmar}
          >
            Sí, cancelar
          </Button>
        </>
      }
    >
      {turno && (
        <div className="flex flex-col gap-3">
          <p className="text-texto-suave">
            {turno.servicio.nombre} en {turno.barberia.nombre}, {textoTurnoLargo(turno.inicio)}. El horario
            queda libre para otra persona.
          </p>
          <AvisoError>{error}</AvisoError>
        </div>
      )}
    </Modal>
  )
}
