import { useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import { cx } from '../../components/ui'
import { diaSemanaCorto, partesDeFecha } from '../../lib/textoFechas'
import { textoDia } from './agenda'

type TiraMesProps = {
  /** Todos los días del mes, "YYYY-MM-DD". */
  dias: string[]
  elegido: string
  hoy: string
  onElegir: (fecha: string) => void
}

/** Deja el día en el centro de la tira (o lo más cerca que se pueda en las puntas). Nunca mueve la página. */
function centrar(tira: HTMLElement, dia: HTMLElement, behavior: ScrollBehavior) {
  const cajaTira = tira.getBoundingClientRect()
  const cajaDia = dia.getBoundingClientRect()
  const corrimiento = cajaDia.left + cajaDia.width / 2 - (cajaTira.left + cajaTira.width / 2)
  tira.scrollTo?.({ left: tira.scrollLeft + corrimiento, behavior })
}

/** Los días del mes en una fila que se desliza, de a 7 a la vista; el elegido, en dorado y centrado. */
export function TiraMes({ dias, elegido, hoy, onElegir }: TiraMesProps) {
  const tira = useRef<HTMLDivElement>(null)
  /** El último día que se centró: al entrar no hay ninguno. */
  const centrado = useRef<string | null>(null)

  useLayoutEffect(() => {
    const anterior = centrado.current
    if (anterior === elegido) return
    centrado.current = elegido
    const boton = tira.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!tira.current || !boton) return
    // Al entrar y al cambiar de mes aparece ya en su lugar; dentro del mes se desliza ("auto" sigue al CSS).
    const mismoMes = anterior?.slice(0, 7) === elegido.slice(0, 7)
    centrar(tira.current, boton, mismoMes ? 'auto' : 'instant')
  }, [elegido])

  /** Las flechas pasan el foco de un día a otro, sin salir del mes; Enter o espacio lo eligen. */
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    // Sin esto, además, el navegador desliza la tira.
    e.preventDefault()
    const actual = (e.target as HTMLElement).closest('button')
    const destino = e.key === 'ArrowLeft' ? actual?.previousElementSibling : actual?.nextElementSibling
    if (!(destino instanceof HTMLElement)) return
    destino.focus({ preventScroll: true })
    centrar(e.currentTarget, destino, 'auto')
  }

  return (
    <div
      ref={tira}
      role="group"
      aria-label="Días del mes"
      onKeyDown={onKeyDown}
      className={cx(
        // Cada día ocupa un séptimo del ancho (6 espacios de 0.375rem entre medio).
        'grid auto-cols-[calc((100%-2.25rem)/7)] grid-flow-col gap-1.5',
        'snap-x snap-mandatory overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth',
        '[-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        // El scroll recorta lo que sobresale: este margen deja lugar para el contorno del foco.
        '-m-1 scroll-px-1 p-1',
      )}
    >
      {dias.map((fecha) => {
        const { dia, diaSemana } = partesDeFecha(fecha)
        const activo = fecha === elegido
        return (
          <button
            key={fecha}
            type="button"
            // Con Tab se entra al día elegido; a los demás se llega con las flechas.
            tabIndex={activo ? 0 : -1}
            aria-pressed={activo}
            aria-label={textoDia(fecha)}
            aria-current={fecha === hoy ? 'date' : undefined}
            onClick={() => onElegir(fecha)}
            className={cx(
              'flex min-h-14 snap-start flex-col items-center justify-center gap-0.5 rounded-tarjeta border transition',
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
