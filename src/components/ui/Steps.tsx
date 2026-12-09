import { Fragment } from 'react'
import { cx } from './cx'

type StepsProps = {
  /** Paso actual, desde 1. */
  current: number
  total: number
  className?: string
}

/** Avance de pasos: círculos de 12px unidos por líneas. Anuncia "Paso X de N". */
export function Steps({ current, total, className }: StepsProps) {
  return (
    <div className={cx('flex items-center', className)}>
      <span className="sr-only">
        Paso {current} de {total}
      </span>
      {Array.from({ length: total }, (_, i) => {
        const paso = i + 1
        const alcanzado = paso <= current
        return (
          <Fragment key={paso}>
            {i > 0 && (
              <span aria-hidden className={cx('h-0.5 w-10', alcanzado ? 'bg-texto' : 'bg-linea-pendiente')} />
            )}
            <span
              aria-hidden
              data-estado={paso < current ? 'hecho' : paso === current ? 'actual' : 'pendiente'}
              className={cx(
                'size-3 shrink-0 rounded-full',
                alcanzado ? 'bg-texto' : 'border-2 border-control-vacio',
              )}
            />
          </Fragment>
        )
      })}
    </div>
  )
}
