import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { MiTurnoResponse } from '../../api/types'
import { Cargando } from '../../auth/RequireAuth'
import { useAuth } from '../../auth/useAuth'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import {
  AppHeader,
  AppShell,
  Button,
  buttonClassName,
  Caption,
  Card,
  Chip,
  EmptyState,
  ICON_PROPS,
  Label,
} from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { useMisTurnosPasados, useMisTurnosProximos } from './consultas'
import { AvatarCliente } from './reserva/AvatarCliente'
import { textoTurno } from './reserva/fechas'
import { agruparPorBarberia, rutaRepetir } from './turnos/misTurnos'
import { ModalCancelarTurno } from './turnos/ModalCancelarTurno'
import { TarjetaTurno } from './turnos/TarjetaTurno'
import { useAgregarAlCalendario } from './turnos/useAgregarAlCalendario'
import { useAhora } from './turnos/useAhora'

/** Historial visible antes de tocar "Ver todo". */
const HISTORIAL_INICIAL = 5

/** /mis-turnos (diseño C7): próximo turno, el resto de los próximos, barberías donde se atendió e historial. */
export function MisTurnosPage() {
  const { usuario } = useAuth()
  const proximos = useMisTurnosProximos()
  const pasados = useMisTurnosPasados()

  const header = (
    <AppHeader
      title={usuario?.nombre ? `Hola, ${usuario.nombre}` : 'Mis turnos'}
      actions={<AvatarCliente to="/mi-cuenta" label="Mi cuenta" />}
    />
  )

  if (proximos.isPending || pasados.isPending) return <Cargando />
  if (proximos.isError || pasados.isError) {
    return (
      <AppShell header={header}>
        <ErrorDeCarga
          error={proximos.error ?? pasados.error}
          onReintentar={() => {
            void proximos.refetch()
            void pasados.refetch()
          }}
        />
      </AppShell>
    )
  }

  const listaProximos = proximos.data.contenido
  const listaPasados = pasados.data.pages.flatMap((p) => p.contenido)

  if (listaProximos.length === 0 && listaPasados.length === 0) {
    return (
      <AppShell header={header}>
        <EmptyState
          icon={<CalendarDays {...ICON_PROPS} />}
          title="Todavía no tenés turnos"
          text="Para reservar, entrá al link que te pasó tu barbería. Tus turnos van a aparecer acá."
        />
      </AppShell>
    )
  }

  return (
    <AppShell header={header}>
      <div className="flex flex-col gap-8 pb-4">
        <Proximos turnos={listaProximos} />
        <MisBarberias pasados={listaPasados} />
        <Historial
          pasados={listaPasados}
          hayMas={pasados.hasNextPage}
          cargandoMas={pasados.isFetchingNextPage}
          onCargarMas={() => void pasados.fetchNextPage()}
        />
      </div>
    </AppShell>
  )
}

function Proximos({ turnos }: { turnos: MiTurnoResponse[] }) {
  const ahora = useAhora()
  const calendario = useAgregarAlCalendario()
  const [aCancelar, setACancelar] = useState<MiTurnoResponse | null>(null)

  if (turnos.length === 0) {
    return (
      <section aria-label="Próximos turnos">
        <Card className="text-center">
          <p className="font-semibold">No tenés turnos próximos</p>
          <Caption className="mt-1">Para reservar, entrá al link de tu barbería.</Caption>
        </Card>
      </section>
    )
  }

  const [proximo, ...resto] = turnos
  const tarjeta = (turno: MiTurnoResponse, destacada: boolean) => (
    <TarjetaTurno
      key={turno.id}
      turno={turno}
      destacada={destacada}
      ahora={ahora}
      calendarioPendiente={calendario.isPending && calendario.variables === turno.id}
      onCalendario={(t) => calendario.mutate(t.id)}
      onCancelar={setACancelar}
    />
  )

  return (
    <section aria-label="Próximos turnos" className="flex flex-col gap-3">
      {tarjeta(proximo, true)}
      {resto.length > 0 && (
        <>
          <Label as="h2" className="mt-3">
            También tenés
          </Label>
          {resto.map((t) => tarjeta(t, false))}
        </>
      )}
      <ModalCancelarTurno turno={aCancelar} onClose={() => setACancelar(null)} />
    </section>
  )
}

function MisBarberias({ pasados }: { pasados: MiTurnoResponse[] }) {
  const barberias = agruparPorBarberia(pasados)
  if (barberias.length === 0) return null
  return (
    <section aria-labelledby="titulo-barberias" className="flex flex-col gap-3">
      <Label as="h2" className="mb-1">
        <span id="titulo-barberias">Mis barberías</span>
      </Label>
      {barberias.map((b) => (
        <Card
          key={b.slug}
          className="flex items-center justify-between gap-3"
          role="group"
          aria-label={b.nombre}
        >
          <div className="min-w-0">
            <Link to={`/${b.slug}`} className="block truncate font-semibold hover:underline">
              {b.nombre}
            </Link>
            <Caption className="truncate">
              {b.visitas === 1 ? '1 visita' : `${b.visitas} visitas`} · Último: {b.ultimoServicio.nombre}
            </Caption>
          </div>
          <Link
            to={rutaRepetir(b.slug, b.ultimoServicio.id)}
            className={buttonClassName('secondary', false, 'shrink-0')}
          >
            Repetir turno
          </Link>
        </Card>
      ))}
    </section>
  )
}

type HistorialProps = {
  pasados: MiTurnoResponse[]
  hayMas: boolean
  cargandoMas: boolean
  onCargarMas: () => void
}

const ESTADO_HISTORIAL: Partial<Record<MiTurnoResponse['estado'], string>> = {
  CANCELADO: 'Cancelado',
  AUSENTE: 'Ausente',
}

function Historial({ pasados, hayMas, cargandoMas, onCargarMas }: HistorialProps) {
  const [verTodo, setVerTodo] = useState(false)
  if (pasados.length === 0) return null
  const visibles = verTodo ? pasados : pasados.slice(0, HISTORIAL_INICIAL)

  return (
    <section aria-labelledby="titulo-historial" className="flex flex-col gap-2">
      <Label as="h2" className="mb-1">
        <span id="titulo-historial">Historial</span>
      </Label>
      <ul className="flex flex-col divide-y divide-borde">
        {visibles.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-medium">{textoTurno(t.inicio)}</p>
              <Caption className="truncate">
                {t.barberia.nombre} · {t.servicio.nombre}
              </Caption>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <p className="font-semibold text-texto">{formatoPrecio(t.precio)}</p>
              {ESTADO_HISTORIAL[t.estado] ? <Chip variant="aviso">{ESTADO_HISTORIAL[t.estado]}</Chip> : null}
              <Link
                to={rutaRepetir(t.barberia.slug, t.servicioId)}
                className="text-detalle font-semibold text-texto underline underline-offset-2"
                aria-label={`Repetir ${t.servicio.nombre} en ${t.barberia.nombre}`}
              >
                Repetir
              </Link>
            </div>
          </li>
        ))}
      </ul>
      {!verTodo && pasados.length > HISTORIAL_INICIAL && (
        <Button variant="ghost" onClick={() => setVerTodo(true)}>
          Ver todo
        </Button>
      )}
      {(verTodo || pasados.length <= HISTORIAL_INICIAL) && hayMas && (
        <Button variant="ghost" loading={cargandoMas} onClick={onCargarMas}>
          Cargar más
        </Button>
      )}
    </section>
  )
}
