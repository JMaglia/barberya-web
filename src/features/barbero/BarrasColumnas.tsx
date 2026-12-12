import { cx } from '../../components/ui'
import { ariaBarras, indiceMayor, proporciones } from './graficos'

type Item = { etiqueta: string; valor: number }

/**
 * Columnas con su valor arriba y su etiqueta abajo (días de la semana, últimos meses). La mayor va en color texto y
 * el resto apagadas; `resaltar` elige otra (ej. el mes que se está viendo).
 */
export function BarrasColumnas({
  titulo,
  items,
  resaltar,
  alto = 'h-24',
}: {
  titulo: string
  items: Item[]
  resaltar?: number
  /** Clase de alto del área de las barras. */
  alto?: string
}) {
  const largos = proporciones(items.map((i) => i.valor))
  const destacada = resaltar ?? indiceMayor(items.map((i) => i.valor))
  return (
    <div role="img" aria-label={ariaBarras(titulo, items)}>
      <div
        aria-hidden
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item, i) => (
          <div key={item.etiqueta} className="flex flex-col items-center gap-1.5">
            <span className={cx('text-detalle font-semibold', i === destacada && 'text-texto')}>
              {item.valor}
            </span>
            <svg className={cx('w-full max-w-10', alto)}>
              <rect width="100%" height="100%" rx={4} className="fill-neutro-bg" />
              {largos[i] > 0 && (
                <rect
                  y={`${(1 - largos[i]) * 100}%`}
                  width="100%"
                  height={`${largos[i] * 100}%`}
                  rx={4}
                  className={i === destacada ? 'fill-texto' : 'fill-borde-fuerte'}
                >
                  <title>{`${item.etiqueta}: ${item.valor}`}</title>
                </rect>
              )}
            </svg>
            <span className={cx('text-detalle', i === destacada && 'font-semibold text-texto')}>
              {item.etiqueta}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
