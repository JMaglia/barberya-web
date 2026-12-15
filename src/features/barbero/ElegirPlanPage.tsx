import type { PlanResponse } from '../../api/types'
import { Button, Card, Chip, cx, Label, Spinner } from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { usePlanes, useSuscripcion } from './consultas'
import { ErrorDeCargaConEspera } from './ErrorDeCargaConEspera'
import { ListaFunciones } from './ListaFunciones'
import { PantallaPanel } from './PantallaPanel'
import { ordenarPlanes, RUTA_PLAN } from './suscripcion'

/**
 * Elegir plan (diseño SU0): los planes del backend, con Pro primero y recomendado. La suscripción solo marca "Tu plan":
 * si falla, los planes se ven igual. Sin Mercado Pago todavía, el botón de pagar queda deshabilitado.
 */
export function ElegirPlanPage() {
  const planes = usePlanes()
  const suscripcion = useSuscripcion()
  return (
    <PantallaPanel titulo="Elegir plan" volverA={RUTA_PLAN}>
      {planes.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : planes.isError ? (
        <ErrorDeCargaConEspera error={planes.error} onReintentar={() => void planes.refetch()} />
      ) : (
        <>
          {ordenarPlanes(planes.data).map((plan) => (
            <TarjetaPlan
              key={plan.codigo}
              plan={plan}
              actual={plan.codigo === suscripcion.data?.codigoPlan}
            />
          ))}
          <div className="flex flex-col gap-2">
            <Button fullWidth disabled aria-describedby="pago-pronto">
              Suscribirme
            </Button>
            <p id="pago-pronto" className="text-center text-detalle">
              Muy pronto vas a poder pagar desde acá
            </p>
          </div>
        </>
      )}
    </PantallaPanel>
  )
}

/** Pro lleva el aspecto de lo seleccionado (como SelectableCard). */
function TarjetaPlan({ plan, actual }: { plan: PlanResponse; actual: boolean }) {
  const recomendado = plan.codigo === 'PRO'
  return (
    <Card
      padding="lg"
      className={cx('flex flex-col gap-3', recomendado && 'border-2! border-oro! bg-oro-sel-bg!')}
      role="group"
      aria-label={`Plan ${plan.nombre}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Label>Plan</Label>
          <p className="mt-1 font-titulo text-titulo font-bold">{plan.nombre}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {recomendado && <Chip variant="oro">Recomendado</Chip>}
          {actual && <Chip>Tu plan</Chip>}
        </div>
      </div>
      <p>
        <span className="font-titulo text-xl font-bold">{formatoPrecio(plan.precioMensual)}</span>
        <span className="text-apagado"> / mes</span>
      </p>
      <ListaFunciones funciones={plan.funciones} />
    </Card>
  )
}
