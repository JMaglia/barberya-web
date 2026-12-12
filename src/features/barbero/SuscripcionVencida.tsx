import { CalendarX } from 'lucide-react'
import { Link } from 'react-router'
import type { SuscripcionResponse } from '../../api/types'
import { buttonClassName, Caption, Card, ICON_PROPS } from '../../components/ui'
import { RUTA_ELEGIR_PLAN, TEXTO_CLIENTES_VENCIDA, textoFechaFin } from './suscripcion'

/** Suscripción vencida (diseño SU2): a esta pantalla lleva cualquier 402 SUSCRIPCION_VENCIDA del panel. */
export function SuscripcionVencida({ suscripcion }: { suscripcion: SuscripcionResponse }) {
  const fecha = textoFechaFin(suscripcion)
  return (
    <div className="flex flex-col gap-4">
      <Card padding="lg" className="flex flex-col items-center gap-3 text-center">
        <span
          aria-hidden
          className="inline-flex size-14 items-center justify-center rounded-full bg-aviso-bg text-aviso"
        >
          <CalendarX {...ICON_PROPS} aria-hidden />
        </span>
        <h2 className="font-titulo text-titulo font-bold">
          {suscripcion.estado === 'CANCELADA' ? 'Tu suscripción está cancelada' : 'Tu suscripción venció'}
        </h2>
        <p className="text-texto-suave">Renovala para seguir usando BarberYA.</p>
        {fecha && <Caption>{fecha}</Caption>}
      </Card>
      <Card>
        <p className="font-semibold">¿Qué pasa con tus clientes?</p>
        <p className="mt-1 text-texto-suave">{TEXTO_CLIENTES_VENCIDA}</p>
      </Card>
      <Link to={RUTA_ELEGIR_PLAN} className={buttonClassName('primary', true)}>
        Elegir plan
      </Link>
    </div>
  )
}
