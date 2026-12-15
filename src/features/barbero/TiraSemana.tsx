import { cx } from '../../components/ui'
import { diaSemanaCorto, partesDeFecha } from '../../lib/textoFechas'
import { textoDia } from './agenda'

type TiraSemanaProps = {
  /** Los 7 días, "YYYY-MM-DD". */
  dias: string[]
  elegido: string
  hoy: string
  onElegir: (fecha: string) => void
}

/** Los 7 días de la semana para saltar de uno a otro; el elegido, en dorado. */
export function TiraSemana({ dias, elegido, hoy, onElegir }: TiraSemanaProps) {
  return (
    <div role="group" aria-label="Día de la semana" className="grid grid-cols-7 gap-1.5">
      {dias.map((fecha) => {
        const { dia, diaSemana } = partesDeFecha(fecha)
        const activo = fecha === elegido
        return (
          <button
            key={fecha}
            type="button"
            aria-pressed={activo}
            aria-label={textoDia(fecha)}
            aria-current={fecha === hoy ? 'date' : undefined}
            onClick={() => onElegir(fecha)}
            className={cx(
              'flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-tarjeta border transition',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
              activo
                ? 'border-transparent bg-oro text-sobre-oro'
                : 'border-borde bg-superficie hover:border-borde-fuerte',
            )}
          >
            <span className={cx('text-[11px]', !activo && 'text-apagado')}>{diaSemanaCorto(diaSemana)}</span>
            <span className="text-base leading-tight font-bold">{dia}</span>
          </button>
        )
      })}
    </div>
  )
}
