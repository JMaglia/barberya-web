import { Link } from 'react-router'
import type { SuscripcionResponse } from '../../api/types'
import { buttonClassName, Caption, Card, Chip, Label, Spinner } from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { useSuscripcion } from './consultas'
import { ErrorDeCargaConEspera } from './ErrorDeCargaConEspera'
import { ListaFunciones } from './ListaFunciones'
import { PantallaPanel } from './PantallaPanel'
import { estaVencida, nombrePlan, RUTA_ELEGIR_PLAN, textoDiasPrueba, textoFechaFin } from './suscripcion'
import { SuscripcionVencida } from './SuscripcionVencida'

/**
 * Mi plan (diseño SU1), desde Ajustes. Si la suscripción venció muestra la pantalla de vencida (SU2): acá manda
 * el manejador del 402 SUSCRIPCION_VENCIDA que registra RaizLayout.
 */
export function PlanPage() {
  const suscripcion = useSuscripcion()
  return (
    <PantallaPanel titulo="Mi plan" volverA="/panel/configuracion">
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
