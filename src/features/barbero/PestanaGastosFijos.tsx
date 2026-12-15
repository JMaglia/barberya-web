import { CalendarClock, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { GastoFijoDelMes } from '../../api/types'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import {
  Button,
  buttonClassName,
  Card,
  Chip,
  cx,
  EmptyState,
  ICON_PROPS,
  Label,
  Spinner,
} from '../../components/ui'
import { esPlanInsuficiente } from '../../lib/errores'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { AvisoPlanPro } from './AvisoPlanPro'
import { useFijosDelMes } from './consultas'
import { RUTA_NUEVO_GASTO_FIJO, textoMes, textoVencimiento } from './gastosFijos'
import { EstadoFijo, ModalGastoFijo, type ModoFijo } from './ModalGastoFijo'

/** Pestaña "Gastos fijos" de Mis gastos: los fijos del mes actual con su estado, pagar y el detalle. */
export function PestanaGastosFijos() {
  const delMes = useFijosDelMes()
  const [abierto, setAbierto] = useState<{ id: number; modo: ModoFijo } | null>(null)

  if (delMes.isPending) {
    return (
      <div className="flex justify-center py-10">
        <Spinner size={28} />
      </div>
    )
  }
  if (esPlanInsuficiente(delMes.error)) return <AvisoPlanPro />
  if (delMes.isError) {
    return <ErrorDeCarga error={delMes.error} onReintentar={() => void delMes.refetch()} />
  }

  const { anio, mes, totalPagado, totalPendiente, fijos } = delMes.data
  // Si el fijo abierto ya no está (se dio de baja sin pagos este mes), el modal se cierra.
  const fijoAbierto = fijos.find((fijo) => fijo.gastoFijoId === abierto?.id)

  const linkNuevo = (
    <Link to={RUTA_NUEVO_GASTO_FIJO} className={buttonClassName('secondary', true)}>
      <Plus {...ICON_PROPS} aria-hidden />
      Nuevo gasto fijo
    </Link>
  )

  if (fijos.length === 0) {
    return (
      <EmptyState
        icon={<CalendarClock {...ICON_PROPS} aria-hidden />}
        title="Todavía no cargaste gastos fijos"
        text="Cargá lo que pagás todos los meses (alquiler, luz, internet) para saber qué te falta pagar."
        action={
          <Link to={RUTA_NUEVO_GASTO_FIJO} className={buttonClassName('secondary')}>
            Cargar un gasto fijo
          </Link>
        }
      />
    )
  }

  return (
    <>
      <Card className="flex flex-col gap-3">
        <Label as="h3">{textoMes(anio, mes)}</Label>
        <dl className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-0.5">
            <dt className="text-detalle">Pagado</dt>
            <dd className="font-titulo text-[20px] font-bold text-texto">{formatoPrecio(totalPagado)}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-detalle">Pendiente</dt>
            <dd className="font-titulo text-[20px] font-bold text-texto">{formatoPrecio(totalPendiente)}</dd>
          </div>
        </dl>
      </Card>

      {linkNuevo}

      <Card padding="none">
        <ul className="divide-y divide-borde">
          {fijos.map((fijo) => (
            <FilaFijo
              key={fijo.gastoFijoId}
              fijo={fijo}
              onAbrir={() => setAbierto({ id: fijo.gastoFijoId, modo: 'detalle' })}
              onPagar={() => setAbierto({ id: fijo.gastoFijoId, modo: 'pagar' })}
            />
          ))}
        </ul>
      </Card>

      <ModalGastoFijo
        key={abierto ? `${abierto.id}-${abierto.modo}` : 0}
        fijo={fijoAbierto}
        anio={anio}
        mes={mes}
        modoInicial={abierto?.modo ?? 'detalle'}
        onClose={() => setAbierto(null)}
      />
    </>
  )
}

function FilaFijo({
  fijo,
  onAbrir,
  onPagar,
}: {
  fijo: GastoFijoDelMes
  onAbrir: () => void
  onPagar: () => void
}) {
  const estado = fijo.estado === 'PAGADO' ? 'Pagado' : 'Pendiente'
  const monto = fijo.pago?.monto ?? fijo.monto
  return (
    <li className={cx('flex flex-col', !fijo.activo && 'opacity-70')}>
      <button
        type="button"
        onClick={onAbrir}
        aria-label={`${fijo.concepto}, ${formatoPrecio(monto)}, ${estado}`}
        className={cx(
          'flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-neutro-bg',
          'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-texto',
        )}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate font-medium text-texto">{fijo.concepto}</span>
          <span className="text-detalle">{textoVencimiento(fijo.diaDelMes)}</span>
          <span className="flex flex-wrap gap-1.5">
            <EstadoFijo fijo={fijo} />
            {!fijo.activo && <Chip>Dado de baja</Chip>}
          </span>
        </span>
        <span className="font-semibold text-texto">{formatoPrecio(monto)}</span>
        <ChevronRight {...ICON_PROPS} size={16} aria-hidden className="shrink-0 text-apagado" />
      </button>
      {fijo.activo && fijo.estado === 'PENDIENTE' && (
        <div className="px-4 pb-3">
          <Button
            variant="secondary"
            fullWidth
            onClick={onPagar}
            aria-label={`Registrar pago de ${fijo.concepto}`}
          >
            Registrar pago
          </Button>
        </div>
      )}
    </li>
  )
}
