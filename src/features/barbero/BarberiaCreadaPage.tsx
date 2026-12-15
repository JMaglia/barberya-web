import { Check, ChevronRight } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router'
import { PantallaAcceso } from '../../components/compartidos/PantallaAcceso'
import { buttonClassName, Caption, Card, ICON_PROPS, Label, Steps } from '../../components/ui'
import type { EstadoBarberiaCreada } from './CrearBarberiaPage'
import { DIAS_PRUEBA } from './suscripcion'
import { TarjetaLink } from './TarjetaLink'

const PASOS = [
  {
    numero: 1,
    titulo: 'Cargá tus servicios',
    detalle: 'Corte, barba, precio y duración',
    to: '/panel/servicios',
  },
  {
    numero: 2,
    titulo: 'Elegí tus horarios',
    detalle: 'Qué días y en qué horario atendés',
    to: '/panel/horarios',
  },
  { numero: 3, titulo: 'Compartí tu link', detalle: 'Instagram o WhatsApp', to: '/panel/compartir' },
]

function leerSlug(estado: unknown): string | null {
  const slug = (estado as Partial<EstadoBarberiaCreada> | null)?.slug
  return typeof slug === 'string' && slug ? slug : null
}

/** "¡Tu barbería está creada!" (diseño AB2): el link para copiar y lo que falta para recibir turnos. */
export function BarberiaCreadaPage() {
  const location = useLocation()
  const slug = leerSlug(location.state)

  // Se llega solo desde el alta (el slug viaja en el state de la navegación).
  if (!slug) return <Navigate to="/panel" replace />

  return (
    <PantallaAcceso
      titulo="¡Tu barbería está creada!"
      bajada={`Ya arrancó tu prueba gratis de ${DIAS_PRUEBA} días. Te faltan dos cosas para recibir turnos.`}
      encabezado={
        <div className="flex flex-col items-start gap-3">
          <span className="inline-flex size-[52px] items-center justify-center rounded-full bg-disponible-bg text-disponible">
            <Check {...ICON_PROPS} size={28} aria-hidden />
          </span>
          <div className="flex items-center gap-3">
            <Steps current={2} total={2} />
            <span aria-hidden>
              <Label>Paso 2 de 2</Label>
            </span>
          </div>
        </div>
      }
    >
      <TarjetaLink slug={slug} />

      <Card padding="none">
        <ol className="divide-y divide-borde">
          {PASOS.map((paso) => (
            <li key={paso.numero}>
              <Link
                to={paso.to}
                className="flex min-h-[60px] items-center gap-3 px-4 py-2 transition hover:bg-neutro-bg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-texto"
              >
                <span
                  aria-hidden
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-borde bg-neutro-bg text-[13px] font-bold text-apagado"
                >
                  {paso.numero}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">{paso.titulo}</span>
                  <Caption as="span">{paso.detalle}</Caption>
                </span>
                <ChevronRight {...ICON_PROPS} size={16} aria-hidden className="text-apagado" />
              </Link>
            </li>
          ))}
        </ol>
      </Card>

      <div className="flex flex-col gap-3">
        <Link to="/panel/servicios" className={buttonClassName('primary', true)}>
          Cargar mi primer servicio
        </Link>
        <Link to="/panel" className={buttonClassName('secondary', true)}>
          Lo hago después
        </Link>
      </div>
    </PantallaAcceso>
  )
}
