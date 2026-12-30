import { useCallback, useId, useState, type KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router'
import type { PlanResponse } from '../../api/types'
import { Button, Card, Chip, cx, Label, SelectableCardGroup, Spinner } from '../../components/ui'
import { useSelectableCardGroup } from '../../components/ui/SelectableCardContext'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { usePlanes, useSuscripcion } from './consultas'
import { ErrorDeCargaConEspera } from './ErrorDeCargaConEspera'
import { ListaFunciones } from './ListaFunciones'
import { PantallaPanel } from './PantallaPanel'
import { leerPlan, ordenarPlanes, planInicial, RUTA_PLAN } from './suscripcion'

/**
 * Elegir plan (diseño SU0): los planes del backend, con Pro primero y recomendado. La suscripción marca "Tu plan" y
 * cuál arranca elegido: si falla, los planes se ven igual, con Pro elegido. Sin Mercado Pago todavía, el botón de pagar queda deshabilitado.
 */
export function ElegirPlanPage() {
  const planes = usePlanes()
  const suscripcion = useSuscripcion()
  const [params] = useSearchParams()
  // null hasta que toca uno: mientras tanto, el que eligió en Mi plan (?plan=) o el que corresponda a la suscripción
  // (que puede llegar después).
  const [tocado, setTocado] = useState<string | null>(null)
  const elegido = tocado ?? leerPlan(params.get('plan')) ?? planInicial(suscripcion.data)
  const nombreElegido = planes.data?.find((plan) => plan.codigo === elegido)?.nombre
  return (
    <PantallaPanel titulo="Elegir plan" volverA={RUTA_PLAN} ancho="medio">
      {planes.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : planes.isError ? (
        <ErrorDeCargaConEspera error={planes.error} onReintentar={() => void planes.refetch()} />
      ) : (
        <>
          <SelectableCardGroup
            label="Elegí tu plan"
            value={elegido}
            onChange={setTocado}
            className="gap-4! lg:grid lg:grid-cols-2"
          >
            {ordenarPlanes(planes.data).map((plan) => (
              <TarjetaPlan
                key={plan.codigo}
                plan={plan}
                actual={plan.codigo === suscripcion.data?.codigoPlan}
              />
            ))}
          </SelectableCardGroup>
          <div className="flex flex-col gap-2">
            <Button fullWidth disabled aria-describedby="pago-pronto">
              {nombreElegido ? `Suscribirme al plan ${nombreElegido}` : 'Suscribirme'}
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

/** Tarjeta elegible de un plan: el mismo comportamiento y aspecto de selección que SelectableCard, con más contenido. */
function TarjetaPlan({ plan, actual }: { plan: PlanResponse; actual: boolean }) {
  const recomendado = plan.codigo === 'PRO'
  const grupo = useSelectableCardGroup()
  const { register } = grupo
  const elegida = grupo.value === plan.codigo
  const idDetalle = useId()

  const ref = useCallback(
    (el: HTMLDivElement | null) => {
      register(plan.codigo, el, false)
      return () => register(plan.codigo, null, false)
    },
    [register, plan.codigo],
  )

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        grupo.move(plan.codigo, 1)
        break
      case 'ArrowUp':
      case 'ArrowLeft':
        grupo.move(plan.codigo, -1)
        break
      case 'Home':
        grupo.move(plan.codigo, 'first')
        break
      case 'End':
        grupo.move(plan.codigo, 'last')
        break
      case ' ':
      case 'Enter':
        grupo.select(plan.codigo)
        break
      default:
        return
    }
    e.preventDefault()
  }

  return (
    <Card
      ref={ref}
      padding="lg"
      className={cx(
        'flex cursor-pointer flex-col gap-3',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
        elegida && 'border-2! border-oro! bg-oro-sel-bg!',
      )}
      role="radio"
      aria-checked={elegida}
      aria-label={`Plan ${plan.nombre}`}
      // Lo de adentro de un radio no se lee solo: los chips, el precio y lo que incluye van como descripción.
      aria-describedby={`${idDetalle}-chips ${idDetalle}-precio ${idDetalle}-incluye`}
      tabIndex={grupo.focusValue === plan.codigo ? 0 : -1}
      onClick={() => grupo.select(plan.codigo)}
      onKeyDown={onKeyDown}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Label>Plan</Label>
          <p className="mt-1 font-titulo text-titulo font-bold">{plan.nombre}</p>
        </div>
        <div id={`${idDetalle}-chips`} className="flex shrink-0 flex-col items-end gap-1.5">
          {recomendado && <Chip variant="oro">Recomendado</Chip>}
          {actual && <Chip>Tu plan</Chip>}
        </div>
      </div>
      <p id={`${idDetalle}-precio`}>
        <span className="font-titulo text-xl font-bold">{formatoPrecio(plan.precioMensual)}</span>
        <span className="text-apagado"> / mes</span>
      </p>
      <div id={`${idDetalle}-incluye`}>
        <ListaFunciones funciones={plan.funciones} />
      </div>
    </Card>
  )
}
