import { Button, Card, Chip, Label, Spinner } from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { useSuscripcion } from './consultas'
import { ErrorDeCargaConEspera } from './ErrorDeCargaConEspera'
import { PantallaPanel } from './PantallaPanel'
import { RUTA_PLAN } from './suscripcion'

/**
 * Elegir plan (diseño SU0). El backend tiene un solo plan y no los lista: se muestra el de la suscripción. Sin
 * Mercado Pago todavía, el botón de pagar queda deshabilitado.
 */
export function ElegirPlanPage() {
  const suscripcion = useSuscripcion()
  return (
    <PantallaPanel titulo="Elegir plan" volverA={RUTA_PLAN}>
      {suscripcion.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : suscripcion.isError ? (
        <ErrorDeCargaConEspera error={suscripcion.error} onReintentar={() => void suscripcion.refetch()} />
      ) : (
        <>
          <Card
            padding="lg"
            className="flex flex-col gap-2"
            role="group"
            aria-label={`Plan ${suscripcion.data.plan}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Label>Plan</Label>
                <p className="mt-1 font-titulo text-titulo font-bold">{suscripcion.data.plan}</p>
              </div>
              <Chip className="shrink-0">Tu plan</Chip>
            </div>
            <p>
              <span className="font-titulo text-xl font-bold">
                {formatoPrecio(suscripcion.data.precioMensual)}
              </span>
              <span className="text-apagado"> / mes</span>
            </p>
          </Card>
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
