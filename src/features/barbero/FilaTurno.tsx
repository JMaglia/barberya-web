import type { TurnoAgendaResponse } from '../../api/types'
import { Avatar, Card, Chip, cx } from '../../components/ui'
import { IconoReloj } from './iconos'
import { turnoEnAgenda } from './turnoEnAgenda'

type FilaTurnoProps = {
  turno: TurnoAgendaResponse
  zona: string
  ahora: Date
  onAbrir: () => void
}

/** Un turno del día: hora a la izquierda y tarjeta con la barra de color de su estado. */
export function FilaTurno({ turno, zona, ahora, onAbrir }: FilaTurnoProps) {
  const { hora, estado, quienCancelo, duracion, barra, atenuado, nombre } = turnoEnAgenda(turno, zona, ahora)
  return (
    <div className="flex items-center gap-2">
      <span className="w-10 shrink-0 font-titulo text-sm font-bold">{hora}</span>
      <Card
        interactive
        padding="none"
        onClick={onAbrir}
        aria-label={nombre}
        className={cx(
          'relative flex min-h-14 min-w-0 items-center gap-2.5 overflow-hidden py-2 pr-3 pl-3.5',
          atenuado,
        )}
      >
        <span aria-hidden className={cx('absolute inset-y-0 left-0 w-[3px]', barra)} />
        <Avatar name={turno.cliente.nombre} size="xs" tone="neutro" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold">{turno.cliente.nombre}</span>
          <span className="flex items-center gap-1 text-xs text-apagado">
            <IconoReloj size={12} className="shrink-0" />
            {/* Si no entra, baja de renglón: no se corta ni el servicio ni la duración. */}
            <span className="min-w-0 wrap-break-word">
              {turno.servicio.nombre} · <span className="whitespace-nowrap">{duracion}</span>
            </span>
          </span>
          {quienCancelo && <span className="text-xs text-apagado">{quienCancelo}</span>}
        </span>
        <Chip variant={estado.variante} size="sm" className="shrink-0">
          {estado.texto}
        </Chip>
      </Card>
    </div>
  )
}
