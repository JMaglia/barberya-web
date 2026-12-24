import { useRef, type MouseEvent, type PointerEvent } from 'react'
import { cx } from '../../components/ui'
import { diaSemanaCorto, partesDeFecha } from '../../lib/textoFechas'
import { textoDia } from './agenda'

type TiraSemanaProps = {
  /** Los 7 días, "YYYY-MM-DD". */
  dias: string[]
  elegido: string
  hoy: string
  onElegir: (fecha: string) => void
  /** Deslizar con el dedo hacia la derecha. */
  onSemanaAnterior: () => void
  /** Deslizar con el dedo hacia la izquierda. */
  onSemanaSiguiente: () => void
}

/** Cuánto hay que deslizar (px, en horizontal) para cambiar de semana. */
const SWIPE_MINIMO = 50

/** Los 7 días de la semana para saltar de uno a otro; el elegido, en dorado. Deslizando se cambia de semana. */
export function TiraSemana({
  dias,
  elegido,
  hoy,
  onElegir,
  onSemanaAnterior,
  onSemanaSiguiente,
}: TiraSemanaProps) {
  const inicio = useRef<{ id: number; x: number; y: number } | null>(null)
  const deslizo = useRef(false)

  function onPointerDown(e: PointerEvent) {
    deslizo.current = false
    // Con el mouse no se desliza, y con dos dedos es otro gesto.
    inicio.current =
      e.pointerType !== 'mouse' && e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null
  }

  function onPointerUp(e: PointerEvent) {
    const desde = inicio.current
    if (!desde || desde.id !== e.pointerId) return
    inicio.current = null
    const dx = e.clientX - desde.x
    const dy = e.clientY - desde.y
    if (Math.abs(dx) < SWIPE_MINIMO || Math.abs(dx) <= Math.abs(dy)) return
    deslizo.current = true
    if (dx < 0) onSemanaSiguiente()
    else onSemanaAnterior()
  }

  // Si el navegador igual manda el click al soltar, el gesto no elige el día.
  function onClickCapture(e: MouseEvent) {
    if (!deslizo.current) return
    deslizo.current = false
    e.stopPropagation()
  }

  return (
    <div
      role="group"
      aria-label="Día de la semana"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (inicio.current = null)}
      onClickCapture={onClickCapture}
      // pan-y: el scroll vertical sigue siendo del navegador; el gesto horizontal nos llega a nosotros.
      className="grid touch-pan-y grid-cols-7 gap-1.5"
    >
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
