import type { TurnoAgendaResponse } from '../../api/types'
import { Avatar, Card, Chip, cx, type ChipVariant } from '../../components/ui'
import { partesEnZona } from '../../lib/fechasEnZona'
import { estadoEnAgenda, textoQuienCancelo } from './agenda'
import { IconoReloj } from './iconos'

const barras: Record<ChipVariant, string> = {
  disponible: 'bg-disponible',
  oro: 'bg-oro',
  neutro: 'bg-apagado',
  aviso: 'bg-aviso',
}

type FilaTurnoProps = {
  turno: TurnoAgendaResponse
  zona: string
  ahora: Date
  onAbrir: () => void
}

/** Un turno del día: hora a la izquierda y tarjeta con la barra de color de su estado. */
export function FilaTurno({ turno, zona, ahora, onAbrir }: FilaTurnoProps) {
  const hora = partesEnZona(turno.inicio, zona).hora
  const estado = estadoEnAgenda(turno, ahora)
  const quienCancelo = textoQuienCancelo(turno)
  const duracion = `${turno.servicio.duracionMin} min`
  return (
    <div className="flex items-center gap-2">
      <span className="w-10 shrink-0 font-titulo text-sm font-bold">{hora}</span>
      <Card
        interactive
        padding="none"
        onClick={onAbrir}
        aria-label={[hora, turno.cliente.nombre, turno.servicio.nombre, duracion, quienCancelo, estado.texto]
          .filter(Boolean)
          .join(', ')}
        className={cx(
          'relative flex min-h-14 min-w-0 items-center gap-2.5 overflow-hidden py-2 pr-3 pl-3.5',
          turno.estado === 'CANCELADO' && 'opacity-80',
        )}
      >
        <span aria-hidden className={cx('absolute inset-y-0 left-0 w-[3px]', barras[estado.variante])} />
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
