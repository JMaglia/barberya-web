import { MapPin } from 'lucide-react'
import { Link, useParams } from 'react-router'
import type { BarberiaPublicaResponse, FranjaHoraria, ServicioPublicoResponse } from '../../api/types'
import { Cargando } from '../../auth/RequireAuth'
import { AppShell, Avatar, buttonClassName, Caption, Chip, ICON_PROPS } from '../../components/ui'
import { NoEncontradoPage } from '../../routes/NoEncontradoPage'
import { esSlugReservado } from '../../routes/slugsReservados'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { useBarberiaPublica, useHorariosPublicos, useServiciosPublicos } from './consultas'
import { AvatarCliente } from './reserva/AvatarCliente'
import { urlComoLlegar } from './reserva/enlaces'
import { ErrorBarberia } from './reserva/ErrorBarberia'
import { estadoApertura, textoApertura } from './reserva/estadoApertura'
import { zonaDe } from './reserva/fechas'

/** /:slug — presentación de la barbería (diseño C0). Se ve sin cuenta. */
export function BarberiaPage() {
  const { slug = '' } = useParams()
  if (esSlugReservado(slug)) return <NoEncontradoPage />
  return <Presentacion slug={slug} />
}

function Presentacion({ slug }: { slug: string }) {
  const barberia = useBarberiaPublica(slug)
  const servicios = useServiciosPublicos(slug)
  const horarios = useHorariosPublicos(slug)

  if (barberia.isPending) return <Cargando />
  if (barberia.isError)
    return <ErrorBarberia error={barberia.error} onReintentar={() => void barberia.refetch()} />

  return (
    <AppShell>
      <div className="flex min-h-14 items-center justify-end">
        <AvatarCliente />
      </div>
      <Datos barberia={barberia.data} servicios={servicios.data} franjas={horarios.data} />
      <div className="mt-auto flex flex-col gap-3 pt-10">
        <Link to={`/${slug}/reservar`} className={buttonClassName('primary', true)}>
          Sacar turno
        </Link>
        <Caption className="text-center">Reservás con tu cuenta de BarberYA</Caption>
      </div>
    </AppShell>
  )
}

type DatosProps = {
  barberia: BarberiaPublicaResponse
  servicios?: ServicioPublicoResponse[]
  franjas?: FranjaHoraria[]
}

function Datos({ barberia, servicios, franjas }: DatosProps) {
  const apertura = franjas ? estadoApertura(franjas, new Date(), zonaDe(barberia)) : null
  // El más barato (no siempre es un corte).
  const desde = servicios?.length ? Math.min(...servicios.map((s) => s.precio)) : null

  return (
    <div className="flex flex-col items-start gap-4 pt-4">
      <Avatar name={barberia.nombre} size="lg" />
      <h1 className="font-titulo text-titulo-grande leading-tight">{barberia.nombre}</h1>
      {barberia.direccion && (
        <p className="flex items-start gap-2 text-texto-suave">
          <MapPin {...ICON_PROPS} aria-hidden className="mt-0.5 shrink-0 text-texto" />
          <span>
            {barberia.direccion} ·{' '}
            <a
              href={urlComoLlegar(barberia.direccion)}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-texto underline underline-offset-2"
            >
              Cómo llegar
            </a>
          </span>
        </p>
      )}
      {(apertura || desde !== null) && (
        <div className="flex flex-wrap gap-2">
          {apertura && (
            <Chip variant={apertura.abierto ? 'disponible' : 'neutro'}>{textoApertura(apertura)}</Chip>
          )}
          {desde !== null && <Chip>Desde {formatoPrecio(desde)}</Chip>}
        </div>
      )}
    </div>
  )
}
