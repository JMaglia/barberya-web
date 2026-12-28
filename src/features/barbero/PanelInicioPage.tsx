import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { BarberiaResponse } from '../../api/types'
import { Avatar, Card, Chip, cx, EmptyState, Label, Spinner } from '../../components/ui'
import {
  ANCHO_PANEL,
  claseFila,
  DATO_COMPU,
  linkTexto,
  RESUMEN_COMPU,
  TITULO_PANEL_COMPU,
} from '../../lib/estilos'
import { partesEnZona } from '../../lib/fechasEnZona'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { textoFechaLarga } from '../../lib/textoFechas'
import { semanaDe } from './agenda'
import { AvisoPrueba } from './AvisoPrueba'
import { BotonesTurno } from './BotonesTurno'
import { useAgenda, useBarberia, useEstadisticasHoy } from './consultas'
import { ErrorDeCargaConEspera } from './ErrorDeCargaConEspera'
import { IconoAgenda, IconoChevronDerecha, IconoCortes, IconoIngresos, IconoTurnosPendientes } from './iconos'
import { proximosTurnos, type TurnoQueQueda } from './inicio'
import { Mosaico } from './Mosaico'
import { TarjetaLink } from './TarjetaLink'

const foco = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto'

function Cargando() {
  return (
    <div className="flex justify-center py-10">
      <Spinner size={28} />
    </div>
  )
}

/**
 * Compu: título y botones; la fila de números; y abajo, los próximos turnos con el link y el aviso de prueba al
 * costado. Cada bloque elige su lugar en la grilla: el orden del DOM es el del celular.
 */
const grillaCompu =
  'lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:grid-rows-[auto_auto_auto_1fr] xl:grid-cols-[minmax(0,1fr)_350px]'

/** Inicio del barbero (diseño E2, vacío EV1): lo de hoy en la zona de la barbería y los turnos que quedan. */
export function PanelInicioPage() {
  const barberia = useBarberia()
  return (
    <section
      className={cx('flex flex-col gap-5 pt-3 lg:pt-1', ANCHO_PANEL.ancho, barberia.isSuccess && grillaCompu)}
    >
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
      <AvisoPrueba className="lg:col-start-2 lg:row-start-4 lg:self-start lg:p-5" />
      <header className="flex items-baseline justify-between gap-3 lg:col-start-1 lg:row-start-1 lg:flex-col lg:gap-0.5">
        <h1 className={cx('text-[22px] leading-tight font-bold', TITULO_PANEL_COMPU)}>Hoy</h1>
        <p className="text-right text-detalle lg:text-[15px]">{textoFechaLarga(hoy)}</p>
      </header>

      <div className="lg:col-span-full lg:row-start-2">
        {resumen.isPending ? (
          <Cargando />
        ) : resumen.isError ? (
          <ErrorDeCargaConEspera error={resumen.error} onReintentar={() => void resumen.refetch()} />
        ) : (
          <Card padding="none" className={cx('flex flex-col gap-3.5 p-[18px] lg:grid-cols-3', RESUMEN_COMPU)}>
            <Link
              to="/panel/estadisticas"
              className={cx('flex items-center gap-3.5 rounded-xl', DATO_COMPU, datoEnCompu, foco)}
            >
              <Mosaico className="size-12 bg-disponible-bg text-disponible lg:size-9 lg:[&>svg]:size-5">
                <IconoIngresos size={24} />
              </Mosaico>
              <span className="min-w-0 lg:contents">
                <span className="block text-detalle lg:text-sm">Ingresos del día</span>
                <span
                  className={cx(
                    'block font-titulo text-[34px] leading-tight font-bold tracking-tight lg:col-span-2',
                    numeroEnCompu,
                  )}
                >
                  {formatoPrecio(resumen.data.facturado)}
                </span>
              </span>
            </Link>
            <div className="grid grid-cols-2 gap-2.5 lg:contents">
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
      </div>

      <div
        className={cx(
          'flex flex-col gap-3 lg:col-start-1 lg:row-span-2 lg:row-start-3 lg:self-start',
          'lg:overflow-hidden lg:rounded-tarjeta lg:border lg:border-borde lg:bg-superficie',
        )}
      >
        <div className="flex items-center justify-between lg:px-5 lg:pt-4">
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

      {/* Solo en compu: en el celular, el link está en el menú y en Ajustes. */}
      <div className="hidden lg:col-start-2 lg:row-start-3 lg:block">
        <TarjetaLink slug={barberia.slug} compartirComo={barberia.nombre} />
      </div>

      <BotonesTurno className="lg:col-span-full lg:row-start-1 lg:justify-self-end" />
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
          huboTurnos ? (
            <>
              Si llega alguien, cargalo con los botones
              {/* En compu están arriba. */}
              <span className="lg:hidden"> de abajo</span>.
            </>
          ) : (
            'Cargá uno con "Nuevo turno" o compartí tu link para que te reserven.'
          )
        }
      />
    )
  }
  return (
    <Card
      padding="none"
      className="overflow-hidden lg:rounded-none lg:border-0 lg:border-t lg:bg-transparent"
    >
      <ul className="divide-y divide-borde" aria-label="Próximos turnos">
        {proximos.map(({ turno, enCurso }) => {
          const hora = partesEnZona(turno.inicio, zona).hora
          const chip = enCurso ? 'En curso' : 'Próximo'
          return (
            <li key={turno.id}>
              <Link
                to={`/panel/agenda?turno=${turno.id}`}
                aria-label={[hora, turno.cliente.nombre, turno.servicio.nombre, chip].join(', ')}
                className={cx(claseFila, 'gap-2.5! px-3.5! lg:min-h-[62px] lg:gap-3.5! lg:px-5!')}
              >
                <span className="w-11 shrink-0 font-titulo text-[15px] font-bold">{hora}</span>
                <Avatar name={turno.cliente.nombre} size="sm" tone="neutro" className="text-xs!" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-semibold">{turno.cliente.nombre}</span>
                  <span className="truncate text-xs text-apagado">
                    {turno.servicio.nombre}
                    <span className="hidden lg:inline"> · {turno.servicio.duracionMin} min</span>
                  </span>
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

/** Cada número en su tarjeta: el ícono y el texto arriba, el número abajo. */
const datoEnCompu = 'lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-x-3 lg:gap-y-2'
const numeroEnCompu = 'lg:text-[28px] xl:text-[34px]'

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
      className={cx(
        'rounded-xl bg-neutro-bg/60 px-3 py-2.5 transition hover:bg-neutro-bg',
        DATO_COMPU,
        datoEnCompu,
        foco,
      )}
    >
      <span className="flex items-center gap-2.5 lg:contents">
        <Mosaico className={cx('size-9 text-crema', fondoIcono)}>{icono}</Mosaico>
        <span
          className={cx(
            'font-titulo text-[22px] leading-none font-bold lg:col-span-2 lg:row-start-2 lg:leading-tight',
            numeroEnCompu,
          )}
        >
          {numero}
        </span>
      </span>
      <span className="mt-1.5 block text-xs text-apagado lg:col-start-2 lg:row-start-1 lg:mt-0 lg:text-sm">
        {texto}
      </span>
    </Link>
  )
}
