import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { MiTurnoResponse } from '../../api/types'
import { Cargando } from '../../auth/RequireAuth'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { AppShell, Button, buttonClassName, Caption, Card, cx, ICON_PROPS, Label } from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { useMisTurnosPasados, useMisTurnosProximos } from './consultas'
import { diaYMes, textoTurno, textoTurnoConMes } from './reserva/fechas'
import { BuscarBarberia } from './turnos/BuscarBarberia'
import { EncabezadoMisTurnos } from './turnos/EncabezadoMisTurnos'
import { CLASE_BOTON_CHICO, CLASE_ETIQUETA_PRINCIPAL, CLASE_TARJETA_PRINCIPAL } from './turnos/estilos'
import { InicialesBarberia } from './turnos/InicialesBarberia'
import { agruparPorBarberia, rutaRepetir, tituloMisTurnos, type BarberiaVisitada } from './turnos/misTurnos'
import { ModalCancelarTurno } from './turnos/ModalCancelarTurno'
import { TarjetaTurno } from './turnos/TarjetaTurno'
import { useAgregarAlCalendario } from './turnos/useAgregarAlCalendario'
import { useAhora } from './turnos/useAhora'

/** Historial visible antes de tocar "Ver todo". */
const HISTORIAL_INICIAL = 3

/** Desde lg, sin barberías ni historial para poner al costado: una sola columna de 480px. */
const CLASE_UNA_COLUMNA = 'lg:max-w-[528px]!'

/**
 * /mis-turnos (diseño C7 v3). Tres casos: con turnos próximos (el primero destacado), sin próximos pero con
 * historial (reservar de nuevo) y cuenta nueva (buscar la barbería por su link).
 */
export function MisTurnosPage() {
  const proximos = useMisTurnosProximos()
  const pasados = useMisTurnosPasados()
  const ahora = useAhora()

  if (proximos.isPending || pasados.isPending) return <Cargando />
  if (proximos.isError || pasados.isError) {
    return (
      <AppShell
        variant="page"
        className={CLASE_UNA_COLUMNA}
        header={<EncabezadoMisTurnos titulo="Mis turnos" />}
      >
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
  const barberias = agruparPorBarberia(listaPasados)
  const conHistorial = listaPasados.length > 0
  const header = (
    <EncabezadoMisTurnos titulo={tituloMisTurnos(listaProximos, listaPasados, new Date(ahora))} />
  )

  if (listaProximos.length === 0 && listaPasados.length === 0) {
    return (
      <AppShell variant="page" className={CLASE_UNA_COLUMNA} header={header}>
        <BuscarBarberia />
      </AppShell>
    )
  }

  return (
    <AppShell variant="page" className={conHistorial ? undefined : CLASE_UNA_COLUMNA} header={header}>
      <div
        className={cx(
          'flex flex-col gap-6 pb-4',
          conHistorial && 'lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-7',
        )}
      >
        <div className="flex flex-col gap-6">
          {listaProximos.length > 0 ? (
            <>
              <Proximos turnos={listaProximos} ahora={ahora} />
              {!conHistorial && <PrimeraVez barberia={listaProximos[0].barberia.nombre} />}
            </>
          ) : (
            <ReservarDeNuevo ultimo={ultimoTurno(listaPasados)} />
          )}
        </div>
        {conHistorial && (
          <div className="flex flex-col gap-6">
            {listaProximos.length > 0 ? (
              <Barberias titulo="Mis barberías" barberias={barberias} />
            ) : (
              <Barberias titulo="Otras barberías" barberias={barberias.slice(1)} />
            )}
            <Historial
              pasados={listaPasados}
              hayMas={pasados.hasNextPage}
              cargandoMas={pasados.isFetchingNextPage}
              onCargarMas={() => void pasados.fetchNextPage()}
            />
          </div>
        )}
      </div>
    </AppShell>
  )
}

/** El último al que fue; si nunca fue a ninguno, el último que reservó. */
function ultimoTurno(pasados: MiTurnoResponse[]) {
  return pasados.find((t) => t.estado === 'COMPLETADO') ?? pasados[0]
}

function Proximos({ turnos, ahora }: { turnos: MiTurnoResponse[]; ahora: number }) {
  const calendario = useAgregarAlCalendario()
  const [aCancelar, setACancelar] = useState<MiTurnoResponse | null>(null)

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
      <Label as="h2" className={CLASE_ETIQUETA_PRINCIPAL}>
        Próximo turno
      </Label>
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

function PrimeraVez({ barberia }: { barberia: string }) {
  return (
    <Card>
      <p className="text-[15px] font-semibold">Es tu primera vez en {barberia}</p>
      <Caption className="mt-1">
        Después de esta visita vas a poder repetir el turno desde acá, sin buscar el link.
      </Caption>
    </Card>
  )
}

function ReservarDeNuevo({ ultimo }: { ultimo: MiTurnoResponse }) {
  const { barberia, servicio } = ultimo
  return (
    <section aria-label="Reservar">
      <Card className={cx('flex flex-col gap-4', CLASE_TARJETA_PRINCIPAL)}>
        <Label className={CLASE_ETIQUETA_PRINCIPAL}>Sin turnos próximos</Label>
        <div className="flex items-center gap-3">
          <InicialesBarberia nombre={barberia.nombre} />
          <div className="min-w-0">
            <h2 className="truncate text-lg leading-tight font-bold">
              <Link to={`/${barberia.slug}`} className="hover:underline">
                {barberia.nombre}
              </Link>
            </h2>
            {ultimo.estado === 'COMPLETADO' && (
              <Caption className="mt-0.5">
                Último: {textoTurnoConMes(ultimo.inicio).split(' · ')[0].toLowerCase()} · {servicio.nombre}
              </Caption>
            )}
          </div>
        </div>
        <Link to={rutaRepetir(barberia.slug, ultimo.servicioId)} className={buttonClassName('primary', true)}>
          <CalendarDays {...ICON_PROPS} aria-hidden />
          {ultimo.estado === 'COMPLETADO' ? 'Reservar de nuevo' : 'Reservar turno'}
        </Link>
      </Card>
    </section>
  )
}

/** Con una sola, una fila; con dos o más, de a dos por renglón. */
function Barberias({ titulo, barberias }: { titulo: string; barberias: BarberiaVisitada[] }) {
  if (barberias.length === 0) return null
  const enGrilla = barberias.length > 1
  return (
    <section aria-labelledby="titulo-barberias" className="flex flex-col gap-3">
      <Label as="h2">
        <span id="titulo-barberias">{titulo}</span>
      </Label>
      <div className={cx('grid gap-2.5', enGrilla && 'grid-cols-2')}>
        {barberias.map((b) => (
          <Card
            key={b.slug}
            className={cx('flex min-w-0 gap-3', enGrilla ? 'flex-col' : 'items-center')}
            role="group"
            aria-label={b.nombre}
          >
            <InicialesBarberia nombre={b.nombre} />
            <div className="min-w-0 flex-1">
              <Link
                to={`/${b.slug}`}
                className={cx(
                  'text-[15px] font-semibold hover:underline',
                  enGrilla ? 'line-clamp-2' : 'block truncate',
                )}
              >
                {b.nombre}
              </Link>
              <Caption className={enGrilla ? undefined : 'truncate'}>
                {b.visitas === 1 ? '1 visita' : `${b.visitas} visitas`} · {b.ultimoServicio.nombre}
              </Caption>
            </div>
            <Link
              to={rutaRepetir(b.slug, b.ultimoServicio.id)}
              className={buttonClassName('secondary', enGrilla, cx(CLASE_BOTON_CHICO, 'shrink-0'))}
            >
              Repetir turno
            </Link>
          </Card>
        ))}
      </div>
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
  const quedanOcultos = visibles.length < pasados.length

  return (
    <section aria-labelledby="titulo-historial">
      <Card padding="none" className="overflow-hidden">
        <div className="flex min-h-12 items-center justify-between pr-1 pl-4">
          <Label as="h2">
            <span id="titulo-historial">Historial</span>
          </Label>
          {quedanOcultos && (
            <Button variant="ghost" className="text-sm!" onClick={() => setVerTodo(true)}>
              Ver todo
            </Button>
          )}
        </div>
        <ul>
          {visibles.map((t) => (
            <FilaHistorial key={t.id} turno={t} />
          ))}
        </ul>
        {!quedanOcultos && hayMas && (
          <div className="border-t border-borde p-1">
            <Button variant="ghost" fullWidth loading={cargandoMas} onClick={onCargarMas}>
              Cargar más
            </Button>
          </div>
        )}
      </Card>
    </section>
  )
}

function FilaHistorial({ turno: t }: { turno: MiTurnoResponse }) {
  const { dia, mes } = diaYMes(t.inicio)
  const estado = ESTADO_HISTORIAL[t.estado]
  return (
    <li className="flex min-h-[62px] items-center gap-3 border-t border-borde pl-4">
      <p className="w-9 shrink-0 text-center">
        <span className="sr-only">{textoTurno(t.inicio)}</span>
        <span aria-hidden className="block leading-tight font-bold">
          {dia}
        </span>
        <span aria-hidden className="block text-[11px] leading-tight text-apagado uppercase">
          {mes}
        </span>
      </p>
      <div className="min-w-0 flex-1 py-2">
        <p className="truncate text-sm font-semibold">{t.servicio.nombre}</p>
        <Caption className="truncate">
          {estado && (
            <>
              <span className="text-aviso">{estado}</span> ·{' '}
            </>
          )}
          {formatoPrecio(t.precio)} · {t.barberia.nombre}
        </Caption>
      </div>
      <Link
        to={rutaRepetir(t.barberia.slug, t.servicioId)}
        className="flex min-h-11 shrink-0 items-center px-4 text-sm font-semibold text-oro-texto hover:underline"
        aria-label={`Repetir ${t.servicio.nombre} en ${t.barberia.nombre}`}
      >
        Repetir
      </Link>
    </li>
  )
}
