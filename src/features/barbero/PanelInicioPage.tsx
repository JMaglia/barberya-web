import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { BarberiaResponse } from '../../api/types'
import { Avatar, buttonClassName, Card, Chip, cx, EmptyState, Label, Spinner } from '../../components/ui'
import { claseFila, linkTexto } from '../../lib/estilos'
import { partesEnZona } from '../../lib/fechasEnZona'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { textoFechaLarga } from '../../lib/textoFechas'
import { semanaDe } from './agenda'
import { AvisoPrueba } from './AvisoPrueba'
import { useAgenda, useBarberia, useEstadisticasHoy } from './consultas'
import { ErrorDeCargaConEspera } from './ErrorDeCargaConEspera'
import {
  IconoAgenda,
  IconoChevronDerecha,
  IconoCortes,
  IconoIngresos,
  IconoNuevoTurno,
  IconoTijeras,
  IconoTurnosPendientes,
} from './iconos'
import { proximosTurnos, type TurnoQueQueda } from './inicio'

const foco = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto'

const mosaico = 'inline-flex shrink-0 items-center justify-center rounded-xl'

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
    <section className="flex flex-col gap-5 pt-3">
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
      <header className="flex items-baseline justify-between gap-3">
        <h1 className="text-[22px] leading-tight font-bold">Hoy</h1>
        <p className="text-right text-detalle">{textoFechaLarga(hoy)}</p>
      </header>

      {resumen.isPending ? (
        <Cargando />
      ) : resumen.isError ? (
        <ErrorDeCargaConEspera error={resumen.error} onReintentar={() => void resumen.refetch()} />
      ) : (
        <Card padding="none" className="flex flex-col gap-3.5 p-[18px]">
          <Link to="/panel/estadisticas" className={cx('flex items-center gap-3.5 rounded-xl', foco)}>
            <span className={cx(mosaico, 'size-12 bg-disponible-bg text-disponible')}>
              <IconoIngresos size={24} />
            </span>
            <span className="min-w-0">
              <span className="block text-detalle">Ingresos del día</span>
              <span className="block font-titulo text-[34px] leading-tight font-bold tracking-tight">
                {formatoPrecio(resumen.data.facturado)}
              </span>
            </span>
          </Link>
          <div className="grid grid-cols-2 gap-2.5">
            <MiniDato
              icono={<IconoCortes />}
              fondoIcono="bg-neutro-bg"
              numero={resumen.data.turnos.completados}
              texto="Cortes realizados"
            />
            <MiniDato
              icono={<IconoTurnosPendientes />}
              fondoIcono="bg-borde-fuerte/70"
              numero={resumen.data.turnos.pendientes}
              texto="Turnos pendientes"
            />
          </div>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <Label as="h2">Próximos turnos</Label>
          <Link to="/panel/agenda" className={cx(linkTexto, 'inline-flex items-center gap-0.5 text-[13px]')}>
            Ver agenda
            <IconoChevronDerecha size={16} />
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
        <Link to="/panel/agenda/sin-turno" className={buttonClassName('secondary', true, 'min-h-14! px-3!')}>
          <IconoTijeras className="shrink-0" />
          Llegó sin turno
        </Link>
        <Link
          to="/panel/agenda/nuevo"
          className={buttonClassName('primary', true, 'min-h-14! px-3! text-[15px]!')}
        >
          <IconoNuevoTurno className="shrink-0" />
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
        icon={<IconoAgenda />}
        title={huboTurnos ? 'No te quedan turnos por hoy' : 'No tenés turnos hoy'}
        text={
          huboTurnos
            ? 'Si llega alguien, cargalo con los botones de abajo.'
            : 'Cargá uno con "Nuevo turno" o compartí tu link para que te reserven.'
        }
      />
    )
  }
  return (
    <Card padding="none" className="overflow-hidden">
      <ul className="divide-y divide-borde" aria-label="Próximos turnos">
        {proximos.map(({ turno, enCurso }) => {
          const hora = partesEnZona(turno.inicio, zona).hora
          const chip = enCurso ? 'En curso' : 'Próximo'
          return (
            <li key={turno.id}>
              <Link
                to={`/panel/agenda?turno=${turno.id}`}
                aria-label={[hora, turno.cliente.nombre, turno.servicio.nombre, chip].join(', ')}
                className={cx(claseFila, 'gap-2.5! px-3.5!')}
              >
                <span className="w-11 shrink-0 font-titulo text-[15px] font-bold">{hora}</span>
                <Avatar name={turno.cliente.nombre} size="sm" tone="neutro" className="text-xs!" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-semibold">{turno.cliente.nombre}</span>
                  <span className="truncate text-xs text-apagado">{turno.servicio.nombre}</span>
                </span>
                <Chip variant={enCurso ? 'oro' : 'neutro'} size="sm" className="shrink-0">
                  {chip}
                </Chip>
                <IconoChevronDerecha size={16} className="shrink-0 text-apagado" />
              </Link>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

type MiniDatoProps = {
  icono: ReactNode
  fondoIcono: string
  numero: number
  texto: string
}

/** Un número del día con su ícono; lleva a la agenda. */
function MiniDato({ icono, fondoIcono, numero, texto }: MiniDatoProps) {
  return (
    <Link
      to="/panel/agenda"
      aria-label={`${texto} ${numero}`}
      className={cx('rounded-xl bg-neutro-bg/60 px-3 py-2.5 transition hover:bg-neutro-bg', foco)}
    >
      <span className="flex items-center gap-2.5">
        <span className={cx(mosaico, 'size-9 text-crema', fondoIcono)}>{icono}</span>
        <span className="font-titulo text-[22px] leading-none font-bold">{numero}</span>
      </span>
      <span className="mt-1.5 block text-xs text-apagado">{texto}</span>
    </Link>
  )
}
