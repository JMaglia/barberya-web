import { useCallback } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { Cargando } from '../../../auth/RequireAuth'
import {
  AppHeader,
  AppShell,
  Caption,
  EmptyState,
  SelectableCard,
  SelectableCardGroup,
  Steps,
} from '../../../components/ui'
import { NoEncontradoPage } from '../../../routes/NoEncontradoPage'
import { esSlugReservado } from '../../../routes/slugsReservados'
import { formatoPrecio } from '../../../lib/formatoPrecio'
import { useBarberiaPublica, useServiciosPublicos } from '../consultas'
import { ErrorBarberia } from './ErrorBarberia'
import { numeroDePaso, TOTAL_PASOS } from './pasos'
import { PasoCuando } from './PasoCuando'

/**
 * /:slug/reservar — lo elegido vive en la query (?servicio, &dia, &hora) para que sobreviva el ida y vuelta del login.
 * Sin servicio válido es el paso 1; con servicio, el paso 2.
 */
export function ReservarPage() {
  const { slug = '' } = useParams()
  if (esSlugReservado(slug)) return <NoEncontradoPage />
  return <Reservar slug={slug} />
}

function Reservar({ slug }: { slug: string }) {
  const [params, setParams] = useSearchParams()
  const barberia = useBarberiaPublica(slug)
  const servicios = useServiciosPublicos(slug)

  /** Cambia parámetros de la query (null los borra). Por defecto reemplaza la entrada del historial. */
  const actualizar = useCallback(
    (cambios: Record<string, string | null>, { push = false } = {}) => {
      setParams(
        (anteriores) => {
          const nuevos = new URLSearchParams(anteriores)
          for (const [clave, valor] of Object.entries(cambios)) {
            if (valor === null) nuevos.delete(clave)
            else nuevos.set(clave, valor)
          }
          return nuevos
        },
        { replace: !push },
      )
    },
    [setParams],
  )

  if (barberia.isPending || servicios.isPending) return <Cargando />
  if (barberia.isError)
    return <ErrorBarberia error={barberia.error} onReintentar={() => void barberia.refetch()} />
  if (servicios.isError) {
    return <ErrorBarberia error={servicios.error} onReintentar={() => void servicios.refetch()} />
  }

  const servicio = servicios.data.find((s) => String(s.id) === params.get('servicio'))
  const header = <AppHeader title={barberia.data.nombre} backTo={`/${slug}`} />

  if (!servicio) {
    return (
      <AppShell variant="page" header={header}>
        <Steps current={numeroDePaso('servicio')} total={TOTAL_PASOS} />
        <h2 className="mt-5 mb-4 font-titulo text-titulo leading-tight lg:mb-6 lg:text-titulo-grande">
          ¿Qué te hacés?
        </h2>
        {servicios.data.length === 0 ? (
          <EmptyState title="Todavía no hay servicios para reservar" text="Volvé a probar en unos días." />
        ) : (
          <SelectableCardGroup
            label="Servicios"
            className="lg:grid lg:grid-cols-2"
            value={null}
            onChange={(id) => actualizar({ servicio: id, dia: null, hora: null }, { push: true })}
          >
            {servicios.data.map((s) => (
              <SelectableCard
                key={s.id}
                value={String(s.id)}
                title={s.nombre}
                subtitle={
                  <span className="flex flex-col gap-0.5">
                    {s.descripcion && <span>{s.descripcion}</span>}
                    <span>
                      {s.duracionMin} min ·{' '}
                      <span className="font-semibold text-texto">{formatoPrecio(s.precio)}</span>
                    </span>
                  </span>
                }
              />
            ))}
          </SelectableCardGroup>
        )}
        <Caption className="mt-6 text-center">Reservás con tu cuenta de BarberYA</Caption>
      </AppShell>
    )
  }

  return (
    <AppShell variant="page" header={header}>
      <PasoCuando
        slug={slug}
        barberia={barberia.data}
        servicio={servicio}
        dia={params.get('dia')}
        hora={params.get('hora')}
        actualizar={actualizar}
      />
    </AppShell>
  )
}
