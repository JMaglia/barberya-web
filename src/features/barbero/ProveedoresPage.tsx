import { ChevronRight, Plus, Truck } from 'lucide-react'
import { useState } from 'react'
import type { ProveedorResponse } from '../../api/types'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { Button, Card, Chip, cx, EmptyState, ICON_PROPS, Modal, Spinner } from '../../components/ui'
import { esPlanInsuficiente } from '../../lib/errores'
import { AvisoPlanPro } from './AvisoPlanPro'
import { useProveedores } from './consultas'
import { FormularioProveedor } from './FormularioProveedor'
import { ModalProveedor } from './ModalProveedor'
import { PantallaPanel } from './PantallaPanel'

/** Proveedores (en Ajustes): alta, edición, baja y reactivación, y el link a las compras de cada uno. */
export function ProveedoresPage() {
  const proveedores = useProveedores(true)
  const [creando, setCreando] = useState(false)
  const [abiertoId, setAbiertoId] = useState<number | null>(null)
  // Si el abierto ya no está en la lista releída, el modal se cierra.
  const abierto = proveedores.data?.find((p) => p.id === abiertoId)

  const encabezado = {
    titulo: 'Proveedores',
    bajada: 'A quién le comprás',
    volverA: '/panel/configuracion',
  }

  if (esPlanInsuficiente(proveedores.error)) {
    return (
      <PantallaPanel {...encabezado}>
        <AvisoPlanPro />
      </PantallaPanel>
    )
  }

  return (
    <PantallaPanel {...encabezado}>
      <Button
        variant="secondary"
        fullWidth
        iconLeft={<Plus {...ICON_PROPS} size={18} aria-hidden />}
        onClick={() => setCreando(true)}
      >
        Nuevo proveedor
      </Button>

      {proveedores.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : proveedores.isError ? (
        <ErrorDeCarga error={proveedores.error} onReintentar={() => void proveedores.refetch()} />
      ) : proveedores.data.length === 0 ? (
        <EmptyState
          icon={<Truck {...ICON_PROPS} aria-hidden />}
          title="Todavía no tenés proveedores"
          text="Cargalos para saber cuánto le comprás a cada uno."
        />
      ) : (
        <Card padding="none">
          <ul className="divide-y divide-borde">
            {proveedores.data.map((proveedor) => (
              <FilaProveedor
                key={proveedor.id}
                proveedor={proveedor}
                onAbrir={() => setAbiertoId(proveedor.id)}
              />
            ))}
          </ul>
        </Card>
      )}

      <Modal open={creando} onClose={() => setCreando(false)} title="Nuevo proveedor">
        {creando && (
          <FormularioProveedor
            proveedor={null}
            onGuardado={() => setCreando(false)}
            onNoEncontrado={() => setCreando(false)}
            onCancelar={() => setCreando(false)}
          />
        )}
      </Modal>
      <ModalProveedor key={abiertoId ?? 0} proveedor={abierto} onClose={() => setAbiertoId(null)} />
    </PantallaPanel>
  )
}

function FilaProveedor({ proveedor, onAbrir }: { proveedor: ProveedorResponse; onAbrir: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onAbrir}
        aria-label={proveedor.activo ? proveedor.nombre : `${proveedor.nombre}, dado de baja`}
        className={cx(
          'flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-neutro-bg',
          'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-texto',
        )}
      >
        <span className={cx('flex min-w-0 flex-1 flex-col', !proveedor.activo && 'opacity-70')}>
          <span className="truncate font-medium text-texto">{proveedor.nombre}</span>
          {proveedor.rubro && <span className="truncate text-detalle">{proveedor.rubro}</span>}
        </span>
        {!proveedor.activo && <Chip>Dado de baja</Chip>}
        <ChevronRight {...ICON_PROPS} size={16} aria-hidden className="shrink-0 text-apagado" />
      </button>
    </li>
  )
}
