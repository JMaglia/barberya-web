import type { DiaAgenda, FranjaHoraria, TurnoAgendaResponse } from '../../api/types'
import { Card, cx, Label } from '../../components/ui'
import { claseFila } from '../../lib/estilos'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { partesDeFecha } from '../../lib/textoFechas'
import {
  bloqueadoTodoElDia,
  contarCancelados,
  minutoEnDia,
  resumenTurnos,
  textoBloqueoEnDia,
  textoCantidad,
  textoDia,
} from './agenda'
import { IconoChevronDerecha } from './iconos'
import { TurnoSemana } from './TurnoSemana'

type VistaSemanaProps = {
  dias: DiaAgenda[]
  hoy: string
  zona: string
  /** Mis horarios, o undefined si no llegaron: sin ellos no se sabe qué día está cerrado. */
  franjas: FranjaHoraria[] | undefined
  onElegir: (fecha: string) => void
  onAbrir: (turno: TurnoAgendaResponse) => void
}

/**
 * Los 7 días de la semana. En el celular, una lista con cuántos turnos tiene cada uno y cuánto suman. En compu, siete
 * columnas: la fila del día pasa a ser el título y abajo van sus turnos. En los dos, tocar el día lleva a su vista.
 */
export function VistaSemana({ dias, hoy, zona, franjas, onElegir, onAbrir }: VistaSemanaProps) {
  const ahora = new Date()
  return (
    <Card padding="none" className="lg:overflow-hidden">
      <ul
        className="divide-y divide-borde lg:grid lg:min-h-[500px] lg:grid-cols-7 lg:divide-x lg:divide-y-0"
        aria-label="Días de la semana"
      >
        {dias.map((dia) => (
          <li key={dia.fecha} className="lg:flex lg:min-w-0 lg:flex-col">
            <BotonDia dia={dia} esHoy={dia.fecha === hoy} onElegir={() => onElegir(dia.fecha)} />
            <TurnosDelDia dia={dia} zona={zona} ahora={ahora} franjas={franjas} onAbrir={onAbrir} />
          </li>
        ))}
      </ul>
    </Card>
  )
}

function BotonDia({ dia, esHoy, onElegir }: { dia: DiaAgenda; esHoy: boolean; onElegir: () => void }) {
  const { cantidad, total } = resumenTurnos(dia.turnos)
  const nombre = textoDia(dia.fecha)
  const [diaSemana, numero, mes] = nombre.split(' ')
  const detalle = cantidad > 0 ? `${textoCantidad(cantidad)} · ${formatoPrecio(total)}` : textoCantidad(0)
  const bloqueado = dia.bloqueos.length > 0
  // Solo vienen con "Ver cancelados".
  const cancelados = contarCancelados(dia.turnos)
  const textoCancelados = cancelados === 1 ? '1 cancelado' : `${cancelados} cancelados`
  return (
    <button
      type="button"
      onClick={onElegir}
      aria-label={`${nombre}${esHoy ? ' (hoy)' : ''}: ${detalle}${cancelados > 0 ? `, ${textoCancelados}` : ''}${bloqueado ? ', con bloqueos' : ''}`}
      className={cx(claseFila, 'lg:min-h-13 lg:px-3')}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cx('font-medium lg:text-sm', esHoy && 'font-bold')}>
          <span className="lg:text-apagado">{diaSemana}</span>{' '}
          <span
            className={cx(
              'lg:font-bold',
              // Marcado, pero sin dorado: no es algo elegido.
              esHoy &&
                'lg:ml-0.5 lg:inline-flex lg:size-7 lg:items-center lg:justify-center lg:rounded-full lg:bg-neutro-bg',
            )}
          >
            {numero}
          </span>
          <span className="lg:hidden"> {mes}</span>
          {esHoy && <Label className="ml-2 inline lg:hidden">Hoy</Label>}
        </span>
        {cancelados > 0 && <span className="text-detalle lg:hidden">{textoCancelados}</span>}
        {bloqueado && <span className="text-detalle lg:hidden">Con bloqueos</span>}
      </span>
      <span className="text-right text-detalle lg:hidden">{detalle}</span>
      <IconoChevronDerecha size={16} className="shrink-0 text-apagado lg:hidden" />
    </button>
  )
}

type TurnosDelDiaProps = Pick<VistaSemanaProps, 'zona' | 'franjas' | 'onAbrir'> & {
  dia: DiaAgenda
  ahora: Date
}

/** Los turnos y bloqueos de un día, en orden de hora. Solo en compu. */
function TurnosDelDia({ dia, zona, ahora, franjas, onAbrir }: TurnosDelDiaProps) {
  const { fecha, turnos, bloqueos } = dia
  const todoElDia = bloqueos.some((b) => bloqueadoTodoElDia(b, fecha, zona))
  const cerrado =
    franjas !== undefined &&
    !franjas.some((franja) => franja.diaSemana === partesDeFecha(fecha).diaSemana) &&
    turnos.length === 0 &&
    bloqueos.length === 0
  const items = [
    ...turnos.map((turno) => ({
      clave: `t${turno.id}`,
      minuto: minutoEnDia(turno.inicio, fecha, zona),
      contenido: <TurnoSemana turno={turno} zona={zona} ahora={ahora} onAbrir={() => onAbrir(turno)} />,
    })),
    ...(todoElDia ? [] : bloqueos).map((b) => ({
      clave: `b${b.id}`,
      minuto: minutoEnDia(b.inicio, fecha, zona),
      contenido: (
        <p className="rounded-swatch border border-dashed border-linea-pendiente px-3 py-2 text-xs text-apagado">
          <span className="block font-semibold">Bloqueado</span>
          {textoBloqueoEnDia(b, fecha, zona)}
          {b.motivo && <span className="block wrap-break-word">{b.motivo}</span>}
        </p>
      ),
    })),
  ].sort((a, b) => a.minuto - b.minuto)

  return (
    <div className="hidden min-w-0 flex-col gap-2 px-1.5 pb-3 lg:flex xl:px-2">
      {todoElDia && <p className="px-1.5 text-[13px] text-apagado">Bloqueado</p>}
      {cerrado && <p className="px-1.5 text-[13px] text-apagado">Cerrado</p>}
      {items.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label={`Turnos del ${textoDia(fecha)}`}>
          {items.map(({ clave, contenido }) => (
            <li key={clave}>{contenido}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
