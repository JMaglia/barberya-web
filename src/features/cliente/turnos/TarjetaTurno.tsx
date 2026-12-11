import { CalendarPlus } from 'lucide-react'
import type { MiTurnoResponse } from '../../../api/types'
import { Button, Caption, Card, Chip, cx, ICON_PROPS, Label } from '../../../components/ui'
import { formatoPrecio } from '../../../lib/formatoPrecio'
import { etiquetaRelativa, textoTurno } from '../reserva/fechas'
import { CLASE_AVISO } from './estilos'
import { sePuedeCancelar } from './misTurnos'

type TarjetaTurnoProps = {
  turno: MiTurnoResponse
  /** Próximo turno: más grande y con las acciones a lo ancho. */
  destacada?: boolean
  /** Hora actual (ms), de useAhora. */
  ahora: number
  calendarioPendiente: boolean
  onCalendario: (turno: MiTurnoResponse) => void
  onCancelar: (turno: MiTurnoResponse) => void
}

/** Un turno próximo: día y hora en la hora de la barbería, barbería, servicio, precio y sus acciones. */
export function TarjetaTurno({
  turno,
  destacada = false,
  ahora,
  calendarioPendiente,
  onCalendario,
  onCancelar,
}: TarjetaTurnoProps) {
  const relativa = etiquetaRelativa(turno.inicio, new Date(ahora))
  const cancelable = sePuedeCancelar(turno, ahora)

  return (
    <Card
      padding={destacada ? 'lg' : 'md'}
      className={cx('flex flex-col', destacada ? 'gap-4 border-borde-fuerte' : 'gap-3')}
      role="group"
      aria-label={`Turno ${textoTurno(turno.inicio)} en ${turno.barberia.nombre}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {destacada && <Label className="mb-1">Próximo turno</Label>}
          <p className={cx('font-titulo leading-tight font-bold', destacada ? 'text-titulo' : 'text-lg')}>
            {textoTurno(turno.inicio)}
          </p>
        </div>
        {relativa && <Chip variant="disponible">{relativa}</Chip>}
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{turno.barberia.nombre}</p>
          <Caption className="truncate">
            {turno.servicio.nombre} · {turno.servicio.duracionMin} min
          </Caption>
        </div>
        <p className="shrink-0 font-semibold text-texto">{formatoPrecio(turno.precio)}</p>
      </div>

      <div className={cx('flex gap-2', destacada ? 'flex-col' : 'flex-wrap')}>
        <Button
          variant={destacada ? 'secondary' : 'ghost'}
          fullWidth={destacada}
          loading={calendarioPendiente}
          iconLeft={<CalendarPlus {...ICON_PROPS} aria-hidden />}
          onClick={() => onCalendario(turno)}
        >
          Agregar al calendario
        </Button>
        {cancelable && (
          <Button
            variant="ghost"
            fullWidth={destacada}
            className={CLASE_AVISO}
            onClick={() => onCancelar(turno)}
          >
            Cancelar
          </Button>
        )}
      </div>
    </Card>
  )
}
