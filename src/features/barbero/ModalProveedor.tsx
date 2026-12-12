import { History, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { esApiError } from '../../api/errors'
import type { ProveedorResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { Button, buttonClassName, Chip, ICON_PROPS, Modal, useToast } from '../../components/ui'
import { useBajaProveedor, useReactivarProveedor } from './consultas'
import { FormularioProveedor } from './FormularioProveedor'
import { rutaHistorialProveedor } from './proveedores'

const MENSAJE_GENERICO = 'No pudimos guardar el cambio. Probá de nuevo.'

type Modo = 'detalle' | 'editar' | 'baja'

const TITULOS: Record<Modo, string> = {
  detalle: 'Proveedor',
  editar: 'Editar proveedor',
  baja: '¿Dar de baja este proveedor?',
}

type ModalProveedorProps = {
  /** El proveedor abierto; undefined cierra el modal (también si desapareció de la lista al releerla). */
  proveedor: ProveedorResponse | undefined
  onClose: () => void
}

/** Datos de un proveedor, con editar, dar de baja (con confirmación), reactivar y el link a sus compras. */
export function ModalProveedor({ proveedor, onClose }: ModalProveedorProps) {
  const { toast } = useToast()
  const baja = useBajaProveedor()
  const reactivar = useReactivarProveedor()
  const [modo, setModo] = useState<Modo>('detalle')
  const [error, setError] = useState<string | null>(null)

  function irA(nuevo: Modo) {
    setError(null)
    setModo(nuevo)
  }

  /** 404: ya no existe: avisa y cierra; la lista se relee sola. */
  function manejarError(e: unknown) {
    if (esApiError(e) && e.status === 404) {
      toast({ tipo: 'error', mensaje: e.detail })
      onClose()
      return
    }
    setError(esApiError(e) ? e.detail : MENSAJE_GENERICO)
  }

  async function confirmarBaja(p: ProveedorResponse) {
    setError(null)
    try {
      await baja.mutateAsync(p.id)
      toast({ tipo: 'exito', mensaje: `Diste de baja a ${p.nombre}` })
      irA('detalle')
    } catch (e) {
      manejarError(e)
    }
  }

  async function confirmarReactivar(p: ProveedorResponse) {
    setError(null)
    try {
      await reactivar.mutateAsync(p.id)
      toast({ tipo: 'exito', mensaje: `Reactivamos a ${p.nombre}` })
    } catch (e) {
      manejarError(e)
    }
  }

  return (
    <Modal
      open={proveedor !== undefined}
      onClose={onClose}
      title={TITULOS[modo]}
      footer={
        proveedor && modo === 'detalle' ? (
          <>
            <Link to={rutaHistorialProveedor(proveedor.id)} className={buttonClassName('secondary', true)}>
              <History {...ICON_PROPS} size={18} aria-hidden />
              Ver compras
            </Link>
            <Button
              variant="secondary"
              fullWidth
              iconLeft={<Pencil {...ICON_PROPS} size={18} aria-hidden />}
              onClick={() => irA('editar')}
            >
              Editar
            </Button>
            {proveedor.activo ? (
              <Button
                variant="ghost"
                fullWidth
                className="text-aviso!"
                iconLeft={<Trash2 {...ICON_PROPS} size={18} aria-hidden />}
                onClick={() => irA('baja')}
              >
                Dar de baja
              </Button>
            ) : (
              <Button
                variant="ghost"
                fullWidth
                loading={reactivar.isPending}
                iconLeft={<RotateCcw {...ICON_PROPS} size={18} aria-hidden />}
                onClick={() => void confirmarReactivar(proveedor)}
              >
                Reactivar
              </Button>
            )}
          </>
        ) : proveedor && modo === 'baja' ? (
          <>
            <Button
              variant="secondary"
              fullWidth
              className="text-aviso!"
              loading={baja.isPending}
              onClick={() => void confirmarBaja(proveedor)}
            >
              Sí, dar de baja
            </Button>
            <Button variant="ghost" fullWidth onClick={() => irA('detalle')}>
              Cancelar
            </Button>
          </>
        ) : undefined
      }
    >
      {proveedor && modo === 'detalle' && (
        <div className="flex flex-col gap-3">
          <DatosProveedor proveedor={proveedor} />
          <AvisoError>{error}</AvisoError>
        </div>
      )}
      {proveedor && modo === 'editar' && (
        <FormularioProveedor
          proveedor={proveedor}
          onGuardado={() => irA('detalle')}
          onNoEncontrado={onClose}
          onCancelar={() => irA('detalle')}
        />
      )}
      {proveedor && modo === 'baja' && (
        <div className="flex flex-col gap-3">
          <p>
            {proveedor.nombre} deja de aparecer al cargar un gasto. Sus compras quedan y lo podés reactivar
            cuando quieras.
          </p>
          <AvisoError>{error}</AvisoError>
        </div>
      )}
    </Modal>
  )
}

function DatosProveedor({ proveedor }: { proveedor: ProveedorResponse }) {
  const datos: [string, string | null][] = [
    ['Rubro', proveedor.rubro],
    ['Teléfono', proveedor.telefono],
    ['Mail', proveedor.email],
    ['Notas', proveedor.notas],
  ]
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[15px]">
      <dt className="text-apagado">Nombre</dt>
      <dd className="flex flex-wrap items-center gap-2 font-semibold break-words text-texto">
        {proveedor.nombre}
        {!proveedor.activo && <Chip>Dado de baja</Chip>}
      </dd>
      {datos
        .filter(([, valor]) => valor !== null)
        .map(([etiqueta, valor]) => (
          <div key={etiqueta} className="contents">
            <dt className="text-apagado">{etiqueta}</dt>
            <dd className="break-words whitespace-pre-line text-texto">{valor}</dd>
          </div>
        ))}
    </dl>
  )
}
