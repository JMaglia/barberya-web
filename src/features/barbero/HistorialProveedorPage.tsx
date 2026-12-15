import { Receipt, Truck } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { esApiError } from '../../api/errors'
import type { BarberiaResponse } from '../../api/types'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { buttonClassName, Card, Chip, EmptyState, ICON_PROPS, Label, Spinner } from '../../components/ui'
import { esPlanInsuficiente } from '../../lib/errores'
import { partesEnZona } from '../../lib/fechasEnZona'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { AvisoPlanPro } from './AvisoPlanPro'
import { idDeRuta } from './clientes'
import { useBarberia, useHistorialProveedor } from './consultas'
import { FilaGasto } from './FilaGasto'
import { agruparPorDia } from './gastos'
import { ModalGasto } from './ModalGasto'
import { PantallaPanel } from './PantallaPanel'
import { RUTA_PROVEEDORES } from './proveedores'

const cargando = (
  <div className="flex justify-center py-10">
    <Spinner size={28} />
  </div>
)

/** Compras a un proveedor: total, cantidad y la lista por día (también si el proveedor está dado de baja). */
export function HistorialProveedorPage() {
  const id = idDeRuta(useParams().id)
  const barberia = useBarberia()

  return (
    <PantallaPanel titulo="Compras al proveedor" volverA={RUTA_PROVEEDORES}>
      {id === null ? (
        <ProveedorNoEncontrado />
      ) : barberia.isPending ? (
        cargando
      ) : barberia.isError ? (
        <ErrorDeCarga error={barberia.error} onReintentar={() => void barberia.refetch()} />
      ) : (
        <Historial id={id} barberia={barberia.data} />
      )}
    </PantallaPanel>
  )
}

/** 404: no existe o es de otra barbería (el backend no distingue). */
function ProveedorNoEncontrado() {
  return (
    <EmptyState
      icon={<Truck {...ICON_PROPS} aria-hidden />}
      title="No encontramos ese proveedor"
      text="Puede que el link esté mal o que el proveedor no sea de tu barbería."
      action={
        <Link to={RUTA_PROVEEDORES} className={buttonClassName('secondary')}>
          Ir a proveedores
        </Link>
      }
    />
  )
}

function Historial({ id, barberia }: { id: number; barberia: BarberiaResponse }) {
  const historial = useHistorialProveedor(id)
  const [abiertoId, setAbiertoId] = useState<number | null>(null)
  const hoy = partesEnZona(new Date(), barberia.zonaHoraria).fecha

  if (historial.isPending) return cargando
  if (esPlanInsuficiente(historial.error)) return <AvisoPlanPro />
  if (historial.isError) {
    return esApiError(historial.error) && historial.error.status === 404 ? (
      <ProveedorNoEncontrado />
    ) : (
      <ErrorDeCarga error={historial.error} onReintentar={() => void historial.refetch()} />
    )
  }

  const { proveedor, totalGastado, cantidadCompras, gastos } = historial.data
  // Si el gasto abierto ya no está (se borró o se le cambió el proveedor), el modal se cierra.
  const abierto = gastos.find((gasto) => gasto.id === abiertoId)

  return (
    <>
      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-titulo text-[20px] leading-tight font-bold break-words">{proveedor.nombre}</h2>
          {!proveedor.activo && <Chip>Dado de baja</Chip>}
        </div>
        <dl className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-0.5">
            <dt className="text-detalle">Total gastado</dt>
            <dd className="font-titulo text-[20px] font-bold text-texto">{formatoPrecio(totalGastado)}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-detalle">Compras</dt>
            <dd className="font-titulo text-[20px] font-bold text-texto">{cantidadCompras}</dd>
          </div>
        </dl>
      </Card>

      {gastos.length === 0 ? (
        <EmptyState
          icon={<Receipt {...ICON_PROPS} aria-hidden />}
          title="Todavía no le compraste nada"
          text="Elegí este proveedor al registrar un gasto y lo vas a ver acá."
        />
      ) : (
        agruparPorDia(gastos, hoy).map((grupo) => (
          <section key={grupo.fecha} aria-label={grupo.titulo} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3 px-1">
              <Label as="h3">{grupo.titulo}</Label>
              <span className="text-detalle">{formatoPrecio(grupo.total)}</span>
            </div>
            <Card padding="none">
              <ul className="divide-y divide-borde">
                {grupo.gastos.map((gasto) => (
                  <FilaGasto key={gasto.id} gasto={gasto} onAbrir={() => setAbiertoId(gasto.id)} />
                ))}
              </ul>
            </Card>
          </section>
        ))
      )}

      <ModalGasto key={abiertoId ?? 0} gasto={abierto} hoy={hoy} onClose={() => setAbiertoId(null)} />
    </>
  )
}
