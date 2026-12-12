import { CalendarDays, CalendarPlus, UserPlus } from 'lucide-react'
import { Link } from 'react-router'
import type { BarberiaResponse } from '../../api/types'
import {
  Avatar,
  buttonClassName,
  Caption,
  Chip,
  cx,
  EmptyState,
  ICON_PROPS,
  Label,
  Spinner,
} from '../../components/ui'
import { linkTexto } from '../../lib/estilos'
import { partesEnZona } from '../../lib/fechasEnZona'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { textoFechaLarga } from '../../lib/textoFechas'
import { semanaDe } from './agenda'
import { AvisoPrueba } from './AvisoPrueba'
import { useAgenda, useBarberia, useEstadisticasHoy } from './consultas'
import { ErrorDeCargaConEspera } from './ErrorDeCargaConEspera'
import { proximosTurnos, type TurnoQueQueda } from './inicio'

const tarjeta =
  'block rounded-tarjeta border border-borde bg-superficie p-4 transition hover:border-borde-fuerte ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto'

function Cargando() {
  return (
    <div className="flex justify-center py-10">
      <Spinner size={28} />
    </div>
  )
}

/** Inicio del barbero (diseño E2, vacío EV1): lo de hoy en la zona de la barbería y los turnos que quedan. */
export function PanelInicioPage() {
  const barberia = useBarberia()
  return (
    <section className="mx-auto flex max-w-[480px] flex-col gap-5 px-5 pt-4 pb-8">
      {barberia.isPending ? (
        <Cargando />
      ) : barberia.isError ? (
        <ErrorDeCargaConEspera error={barberia.error} onReintentar={() => void barberia.refetch()} />
      ) : (
        <ContenidoInicio barberia={barberia.data} />
      )}
    </section>
  )
}

function ContenidoInicio({ barberia }: { barberia: BarberiaResponse }) {
  const zona = barberia.zonaHoraria
  const ahora = new Date()
  const hoy = partesEnZona(ahora, zona).fecha
  const resumen = useEstadisticasHoy()
  // La semana entera, con la misma clave que la agenda: al ir a ver un turno ya está cargada.
  const semana = semanaDe(hoy)
  const agenda = useAgenda(semana.desde, semana.hasta, false)
  const turnosHoy = agenda.data?.dias.find((d) => d.fecha === hoy)?.turnos ?? []

  return (
    <>
      <AvisoPrueba />
      <header>
        <h1 className="font-titulo text-titulo font-bold">Hoy</h1>
        <p className="text-texto-suave">{textoFechaLarga(hoy)}</p>
      </header>

      {resumen.isPending ? (
        <Cargando />
      ) : resumen.isError ? (
        <ErrorDeCargaConEspera error={resumen.error} onReintentar={() => void resumen.refetch()} />
      ) : (
        <div className="flex flex-col gap-2">
          <Link to="/panel/estadisticas" className={tarjeta}>
            <Label>Ingresos del día</Label>
            <span className="mt-1 block font-titulo text-titulo-grande font-bold">
              {formatoPrecio(resumen.data.facturado)}
            </span>
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <Link to="/panel/agenda" className={tarjeta}>
              <Label>Cortes realizados</Label>
              <span className="mt-1 block font-titulo text-titulo font-bold">
                {resumen.data.turnos.completados}
              </span>
            </Link>
            <Link to="/panel/agenda" className={tarjeta}>
              <Label>Turnos pendientes</Label>
              <span className="mt-1 block font-titulo text-titulo font-bold">
                {resumen.data.turnos.pendientes}
              </span>
            </Link>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <Label as="h2">Próximos turnos</Label>
          <Link to="/panel/agenda" className={cx(linkTexto, 'text-detalle')}>
            Ver agenda
          </Link>
        </div>
        {agenda.isPending ? (
          <Cargando />
        ) : agenda.isError ? (
          <ErrorDeCargaConEspera error={agenda.error} onReintentar={() => void agenda.refetch()} />
        ) : (
          <ListaProximos
            proximos={proximosTurnos(turnosHoy, ahora)}
            huboTurnos={turnosHoy.length > 0}
            zona={zona}
          />
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Link to="/panel/agenda/sin-turno" className={buttonClassName('secondary', true, 'min-h-[54px] px-4')}>
          <UserPlus {...ICON_PROPS} aria-hidden />
          Llegó sin turno
        </Link>
        <Link to="/panel/agenda/nuevo" className={buttonClassName('primary', true, 'px-4')}>
          <CalendarPlus {...ICON_PROPS} aria-hidden />
          Nuevo turno
        </Link>
      </div>
    </>
  )
}

function ListaProximos({
  proximos,
  huboTurnos,
  zona,
}: {
  proximos: TurnoQueQueda[]
  /** Si hoy hubo turnos (aunque ya hayan pasado): cambia el mensaje del vacío. */
  huboTurnos: boolean
  zona: string
}) {
  if (proximos.length === 0) {
    return (
      <EmptyState
        className="py-6"
        icon={<CalendarDays {...ICON_PROPS} aria-hidden />}
        title={huboTurnos ? 'No te quedan turnos por hoy' : 'No tenés turnos hoy'}
        text={
          huboTurnos
            ? 'Si llega alguien, cargalo con los botones de abajo.'
            : 'Cargá uno con "Nuevo turno" o compartí tu link para que te reserven.'
        }
      />
    )
  }
  // "Próximo" marca solo el siguiente que todavía no empezó.
  const siguiente = proximos.findIndex((p) => !p.enCurso)
  return (
    <ul className="flex flex-col gap-2" aria-label="Próximos turnos">
      {proximos.map(({ turno, enCurso }, i) => {
        const hora = partesEnZona(turno.inicio, zona).hora
        const chip = enCurso ? 'En curso' : i === siguiente ? 'Próximo' : null
        return (
          <li key={turno.id}>
            <Link
              to={`/panel/agenda?turno=${turno.id}`}
              aria-label={[hora, turno.cliente.nombre, turno.servicio.nombre, chip].filter(Boolean).join(', ')}
              className={cx(tarjeta, 'flex items-center gap-3')}
            >
              <span className="w-12 shrink-0 font-titulo text-lg font-bold">{hora}</span>
              <Avatar name={turno.cliente.nombre} size="sm" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold">{turno.cliente.nombre}</span>
                <Caption as="span" className="truncate">
                  {turno.servicio.nombre}
                </Caption>
              </span>
              {chip && (
                <Chip variant={enCurso ? 'oro' : 'neutro'} className="shrink-0">
                  {chip}
                </Chip>
              )}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
