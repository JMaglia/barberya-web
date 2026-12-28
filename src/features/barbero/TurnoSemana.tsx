import type { TurnoAgendaResponse } from '../../api/types'
import { cx } from '../../components/ui'
import { turnoEnAgenda } from './turnoEnAgenda'

type TurnoSemanaProps = {
  turno: TurnoAgendaResponse
  zona: string
  ahora: Date
  onAbrir: () => void
}

/**
 * Un turno en la semana de compu: hora, cliente y servicio, con la barra de color de su estado. "Cancelado" y "No vino"
 * van además escritos: tienen el mismo color.
 */
export function TurnoSemana({ turno, zona, ahora, onAbrir }: TurnoSemanaProps) {
  const { hora, estado, barra, atenuado, nombre } = turnoEnAgenda(turno, zona, ahora)
  return (
    <button
      type="button"
      onClick={onAbrir}
      aria-label={nombre}
      title={turno.cliente.nombre}
      className={cx(
        'relative flex w-full min-w-0 flex-col overflow-hidden rounded-swatch bg-neutro-bg/60 py-2 pr-2 pl-3 text-left',
        'transition hover:bg-neutro-bg focus-visible:outline-2 focus-visible:outline-texto',
        atenuado,
      )}
    >
      <span aria-hidden className={cx('absolute inset-y-0 left-0 w-[3px]', barra)} />
      <span className="font-titulo text-[13px] leading-snug font-bold">{hora}</span>
      <span className="line-clamp-2 text-[13px] leading-snug font-semibold wrap-break-word">{turno.cliente.nombre}</span>
      <span className="text-xs wrap-break-word text-apagado">{turno.servicio.nombre}</span>
      {(turno.estado === 'CANCELADO' || turno.estado === 'AUSENTE') && (
        <span className="mt-0.5 text-xs font-semibold text-aviso">{estado.texto}</span>
      )}
    </button>
  )
}
