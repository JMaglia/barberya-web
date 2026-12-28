import { ChevronRight, MapPin } from 'lucide-react'
import { Link, useParams } from 'react-router'
import type { BarberiaPublicaResponse, FranjaHoraria, ServicioPublicoResponse } from '../../api/types'
import { Cargando } from '../../auth/RequireAuth'
import {
  AppShell,
  Avatar,
  buttonClassName,
  Caption,
  Card,
  Chip,
  cx,
  ICON_PROPS,
  Label,
} from '../../components/ui'
import { NoEncontradoPage } from '../../routes/NoEncontradoPage'
import { esSlugReservado } from '../../routes/slugsReservados'
import { claseFila } from '../../lib/estilos'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { useBarberiaPublica, useHorariosPublicos, useServiciosPublicos } from './consultas'
import { urlComoLlegar } from './reserva/enlaces'
import { ErrorBarberia } from './reserva/ErrorBarberia'
import { estadoApertura, textoApertura } from './reserva/estadoApertura'
import { zonaDe } from './reserva/fechas'
import { rutaRepetir } from './turnos/misTurnos'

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
    <AppShell variant="page">
      <div className="flex flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-[minmax(0,1fr)_minmax(0,506px)] lg:items-start lg:gap-12 lg:pt-10">
        <div className="flex flex-1 flex-col">
          <Datos barberia={barberia.data} servicios={servicios.data} franjas={horarios.data} />
          <div className="mt-auto flex flex-col gap-3 pt-10 lg:mt-0 lg:max-w-[320px] lg:pt-8">
            <Link to={`/${slug}/reservar`} className={buttonClassName('primary', true)}>
              Sacar turno
            </Link>
            <Caption className="text-center lg:hidden">Reservás con tu cuenta de BarberYA</Caption>
          </div>
        </div>
        {!!servicios.data?.length && <Servicios slug={slug} servicios={servicios.data} />}
      </div>
    </AppShell>
  )
}

/** Solo en compu: cada servicio lleva directo a elegir el día. En el celular se eligen al tocar "Sacar turno". */
function Servicios({ slug, servicios }: { slug: string; servicios: ServicioPublicoResponse[] }) {
  return (
    <section aria-labelledby="titulo-servicios" className="hidden lg:block">
      <Card padding="none" className="overflow-hidden">
        <Label as="h2" className="px-5 py-4">
          <span id="titulo-servicios">Servicios</span>
        </Label>
        <ul>
          {servicios.map((s) => (
            <li key={s.id} className="border-t border-borde">
              <Link to={rutaRepetir(slug, s.id)} className={cx(claseFila, 'min-h-[72px]! px-5!')}>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{s.nombre}</span>
                  <span className="block text-sm text-apagado">
                    {s.descripcion && `${s.descripcion} · `}
                    {s.duracionMin} min
                  </span>
                </span>
                <span className="shrink-0 font-bold">{formatoPrecio(s.precio)}</span>
                <ChevronRight {...ICON_PROPS} aria-hidden className="shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </section>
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
