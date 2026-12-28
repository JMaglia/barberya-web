import { CalendarDays, CalendarPlus, MapPin, MessageCircle } from 'lucide-react'
import type { MiTurnoResponse } from '../../../api/types'
import { Button, buttonClassName, Caption, Card, cx, ICON_PROPS } from '../../../components/ui'
import { formatoPrecio } from '../../../lib/formatoPrecio'
import { linkWhatsApp } from '../../../lib/whatsapp'
import { urlComoLlegar } from '../reserva/enlaces'
import { cuandoEs, cuantoFalta, textoTurno, textoTurnoConMes } from '../reserva/fechas'
import { CLASE_AVISO, CLASE_BOTON_CHICO, CLASE_TARJETA_PRINCIPAL } from './estilos'
import { InicialesBarberia } from './InicialesBarberia'
import { sePuedeCancelar } from './misTurnos'

type TarjetaTurnoProps = {
  turno: MiTurnoResponse
  /** Próximo turno: la tarjeta principal, con el dorado. */
  destacada?: boolean
  /** Hora actual (ms), de useAhora. */
  ahora: number
  calendarioPendiente: boolean
  onCalendario: (turno: MiTurnoResponse) => void
  onCancelar: (turno: MiTurnoResponse) => void
}

const linkChico = buttonClassName('secondary', false, cx(CLASE_BOTON_CHICO, 'flex-1'))

/**
 * Un turno próximo. Las acciones cambian según el momento: hoy, cómo llegar en vez del calendario; si ya no se
 * puede cancelar, escribirle a la barbería.
 */
export function TarjetaTurno({
  turno,
  destacada = false,
  ahora,
  calendarioPendiente,
  onCalendario,
  onCancelar,
}: TarjetaTurnoProps) {
  const { barberia, servicio } = turno
  const falta = cuantoFalta(turno.inicio, new Date(ahora))
  const esHoy = falta === 'Hoy'
  const cancelable = sePuedeCancelar(turno, ahora)
  const whatsapp =
    !cancelable && barberia.telefono
      ? linkWhatsApp(
          barberia.telefono,
          `Hola, te escribo por mi turno: ${textoTurno(turno.inicio)} (${servicio.nombre}).`,
        )
      : null

  return (
    <Card
      className={cx('flex flex-col gap-3', destacada && CLASE_TARJETA_PRINCIPAL)}
      role="group"
      aria-label={`Turno ${textoTurno(turno.inicio)} en ${barberia.nombre}`}
    >
      <div className="flex items-center gap-3">
        <InicialesBarberia nombre={barberia.nombre} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{barberia.nombre}</p>
          <Caption className="truncate">
            {servicio.nombre} · {servicio.duracionMin} min
          </Caption>
        </div>
        <p className="shrink-0 font-bold">{formatoPrecio(turno.precio)}</p>
      </div>

      <div className="flex items-center gap-3 rounded-xl bg-neutro-bg px-3 py-2.5">
        <CalendarDays {...ICON_PROPS} aria-hidden className="shrink-0" />
        <p className="min-w-0 flex-1 text-[15px] font-semibold">{textoTurnoConMes(turno.inicio)}</p>
        <p className={cx('shrink-0 text-[13px] font-semibold', destacada && 'text-oro-texto')}>{falta}</p>
      </div>

      {esHoy && barberia.direccion && (
        <p className="flex items-center gap-3 px-3 text-sm">
          <MapPin {...ICON_PROPS} aria-hidden className="shrink-0" />
          {barberia.direccion}
        </p>
      )}

      <div className="flex gap-2 empty:hidden">
        {!esHoy && (
          <Button
            variant="secondary"
            className={cx(CLASE_BOTON_CHICO, 'flex-1')}
            loading={calendarioPendiente}
            iconLeft={<CalendarPlus {...ICON_PROPS} aria-hidden />}
            aria-label="Agregar al calendario"
            onClick={() => onCalendario(turno)}
          >
            Calendario
          </Button>
        )}
        {esHoy && barberia.direccion && (
          <a
            href={urlComoLlegar(barberia.direccion)}
            target="_blank"
            rel="noopener noreferrer"
            className={linkChico}
          >
            <MapPin {...ICON_PROPS} aria-hidden />
            Cómo llegar
          </a>
        )}
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={linkChico}>
            <MessageCircle {...ICON_PROPS} aria-hidden />
            Escribirle
          </a>
        )}
        {cancelable && (
          <Button
            variant="secondary"
            className={cx(CLASE_BOTON_CHICO, CLASE_AVISO, 'flex-1 border-aviso/40!')}
            onClick={() => onCancelar(turno)}
          >
            Cancelar
          </Button>
        )}
      </div>

      <Caption>
        {cancelable
          ? `Podés cancelar hasta ${cuandoEs(turno.cancelableHasta, new Date(ahora))}.`
          : 'Ya pasó el plazo para cancelar desde acá. Si no llegás, avisale a la barbería.'}
      </Caption>
    </Card>
  )
}
