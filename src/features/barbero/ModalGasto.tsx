import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { esApiError } from '../../api/errors'
import type { GastoResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { Button, ICON_PROPS, Modal, useToast } from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { useBorrarGasto } from './consultas'
import { DatosGasto } from './DatosGasto'
import { FormularioGasto } from './FormularioGasto'

const MENSAJE_NO_ENCONTRADO = 'No encontramos ese gasto'
const MENSAJE_GENERICO = 'No pudimos borrar el gasto. Probá de nuevo.'

type Modo = 'detalle' | 'editar' | 'borrar'

const TITULOS: Record<Modo, string> = {
  detalle: 'Detalle del gasto',
  editar: 'Editar gasto',
  borrar: '¿Borrar este gasto?',
}

type ModalGastoProps = {
  /** El gasto abierto; undefined cierra el modal (también si desapareció de la lista al releerla). */
  gasto: GastoResponse | undefined
  hoy: string
  onClose: () => void
}

/** Detalle de un gasto variable, con editar (el mismo formulario del alta) y borrar con confirmación. */
export function ModalGasto({ gasto, hoy, onClose }: ModalGastoProps) {
  const { toast } = useToast()
  const borrar = useBorrarGasto()
  const [modo, setModo] = useState<Modo>('detalle')
  const [error, setError] = useState<string | null>(null)

  async function confirmarBorrado(id: number) {
    setError(null)
    try {
      await borrar.mutateAsync(id)
      toast({ tipo: 'exito', mensaje: 'Borramos el gasto' })
      onClose()
    } catch (e) {
      if (esApiError(e) && e.status === 404) {
        // Ya lo habían borrado (o es un fijo): la lista se relee sola.
        toast({ tipo: 'error', mensaje: MENSAJE_NO_ENCONTRADO })
        onClose()
        return
      }
      setError(esApiError(e) ? e.detail : MENSAJE_GENERICO)
    }
  }

  return (
    <Modal
      open={gasto !== undefined}
      onClose={onClose}
      title={TITULOS[modo]}
      footer={
        gasto && modo === 'detalle' ? (
          <>
            <Button
              variant="secondary"
              fullWidth
              iconLeft={<Pencil {...ICON_PROPS} size={18} aria-hidden />}
              onClick={() => setModo('editar')}
            >
              Editar
            </Button>
            <Button
              variant="ghost"
              fullWidth
              className="text-aviso!"
              iconLeft={<Trash2 {...ICON_PROPS} size={18} aria-hidden />}
              onClick={() => setModo('borrar')}
            >
              Borrar
            </Button>
          </>
        ) : gasto && modo === 'borrar' ? (
          <>
            <Button
              variant="secondary"
              fullWidth
              className="text-aviso!"
              loading={borrar.isPending}
              onClick={() => void confirmarBorrado(gasto.id)}
            >
              Sí, borrar
            </Button>
            <Button variant="ghost" fullWidth onClick={() => setModo('detalle')}>
              Cancelar
            </Button>
          </>
        ) : undefined
      }
    >
      {gasto && modo === 'detalle' && <DatosGasto gasto={gasto} />}
      {gasto && modo === 'editar' && (
        <FormularioGasto
          gasto={gasto}
          hoy={hoy}
          onGuardado={() => setModo('detalle')}
          onCancelar={() => setModo('detalle')}
        />
      )}
      {gasto && modo === 'borrar' && (
        <div className="flex flex-col gap-3">
          <p>
            Se borra «{gasto.descripcion}» de {formatoPrecio(gasto.monto)} y deja de sumar en tus gastos. No
            se puede deshacer.
          </p>
          <AvisoError>{error}</AvisoError>
        </div>
      )}
    </Modal>
  )
}
