import { Hourglass } from 'lucide-react'
import { Link } from 'react-router'
import type { SuscripcionResponse } from '../../api/types'
import { buttonClassName, Caption, Card, Chip, ICON_PROPS, Label, Spinner } from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { usePlanes, useSuscripcion } from './consultas'
import { ErrorDeCargaConEspera } from './ErrorDeCargaConEspera'
import { ListaFunciones } from './ListaFunciones'
import { PantallaPanel } from './PantallaPanel'
import {
  estaVencida,
  funcionesQueFaltan,
  nombrePlan,
  RUTA_ELEGIR_PLAN,
  textoDiasPrueba,
  textoFechaFin,
} from './suscripcion'
import { SuscripcionVencida } from './SuscripcionVencida'
import { TarjetaPlanComparada } from './TarjetaPlanComparada'

/**
 * Mi plan (diseño SU1), desde Ajustes: los planes para comparar, con el actual marcado. Si la suscripción venció muestra la pantalla de vencida (SU2): acá manda
 * el manejador del 402 SUSCRIPCION_VENCIDA que registra RaizLayout.
 */
export function PlanPage() {
  const suscripcion = useSuscripcion()
  const vigente = suscripcion.isSuccess && !estaVencida(suscripcion.data)
  return (
    <PantallaPanel titulo="Mi plan" volverA="/panel/configuracion" ancho={vigente ? 'medio' : 'angosto'}>
      {suscripcion.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : suscripcion.isError ? (
        <ErrorDeCargaConEspera error={suscripcion.error} onReintentar={() => void suscripcion.refetch()} />
      ) : estaVencida(suscripcion.data) ? (
        <SuscripcionVencida suscripcion={suscripcion.data} />
      ) : (
        <MiPlan suscripcion={suscripcion.data} />
      )}
    </PantallaPanel>
  )
}

function MiPlan({ suscripcion }: { suscripcion: SuscripcionResponse }) {
  const planes = usePlanes()
  const enPrueba = suscripcion.estado === 'PRUEBA'
  const fecha = textoFechaFin(suscripcion)

  if (planes.isPending) {
    return (
      <div className="flex justify-center py-10">
        <Spinner size={28} />
      </div>
    )
  }
  // Sin la lista (o si no trae el plan actual) no hay qué comparar: se ve el actual, que ya vino con la suscripción.
  if (!planes.data?.some((plan) => plan.codigo === suscripcion.codigoPlan)) {
    return <SoloPlanActual suscripcion={suscripcion} />
  }

  return (
    <>
      {enPrueba && (
        <Card role="status" className="flex items-center gap-3">
          <Hourglass {...ICON_PROPS} aria-hidden className="shrink-0" />
          <div className="min-w-0">
            <p className="font-semibold">{textoDiasPrueba(suscripcion.diasRestantes)}</p>
            {fecha && <Caption>{fecha}</Caption>}
          </div>
        </Card>
      )}
      <div className="mt-3 grid gap-7 lg:grid-cols-2 lg:gap-4">
        {planes.data.map((plan) => (
          <TarjetaPlanComparada
            key={plan.codigo}
            plan={plan}
            noIncluye={funcionesQueFaltan(plan, planes.data)}
            actual={
              plan.codigo === suscripcion.codigoPlan
                ? {
                    estado: enPrueba ? 'En prueba' : 'Activa',
                    enPrueba,
                    // En la prueba, la fecha ya va en el aviso de arriba.
                    fecha: enPrueba ? null : fecha,
                  }
                : undefined
            }
          />
        ))}
      </div>
      <p className="text-center text-detalle">
        Sin comisión por reserva · Pronto vas a poder pagar con Mercado Pago · Cancelás cuando quieras
      </p>
    </>
  )
}

function SoloPlanActual({ suscripcion }: { suscripcion: SuscripcionResponse }) {
  const enPrueba = suscripcion.estado === 'PRUEBA'
  const fecha = textoFechaFin(suscripcion)
  return (
    <>
      <Card padding="lg" className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Label>Tu plan</Label>
            <p className="mt-1 font-titulo text-titulo font-bold">{nombrePlan(suscripcion)}</p>
          </div>
          <Chip variant={enPrueba ? 'neutro' : 'disponible'} className="shrink-0">
            {enPrueba ? 'En prueba' : 'Activa'}
          </Chip>
        </div>
        <p>
          <span className="font-titulo text-xl font-bold">{formatoPrecio(suscripcion.precioMensual)}</span>
          <span className="text-apagado"> / mes</span>
        </p>
        {enPrueba && <p className="font-semibold">{textoDiasPrueba(suscripcion.diasRestantes)}</p>}
        {fecha && <Caption>{fecha}</Caption>}
        {suscripcion.funciones && <ListaFunciones funciones={suscripcion.funciones} />}
      </Card>
      <Link to={RUTA_ELEGIR_PLAN} className={buttonClassName('primary', true)}>
        {enPrueba ? 'Elegir plan' : 'Cambiar plan'}
      </Link>
    </>
  )
}
