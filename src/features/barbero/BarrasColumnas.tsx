import { cx } from '../../components/ui'
import { ariaBarras, indicesMayores, proporciones } from './graficos'

type Item = { etiqueta: string; valor: number }

/** Color de las columnas destacadas: crema (la mayor) o coral (ej. los cancelados del mes que se ve). */
type Tono = 'crema' | 'aviso'

const RELLENO: Record<Tono, string> = { crema: 'fill-crema', aviso: 'fill-aviso' }

/**
 * Columnas con su valor arriba y su etiqueta abajo (días de la semana, últimos meses). Se destacan las mayores (si
 * empatan, todas) y el resto va apagado; `resaltar` elige otras (ej. el mes que se está viendo).
 */
export function BarrasColumnas({
  titulo,
  items,
  resaltar,
  tono = 'crema',
  alto = 'h-24',
}: {
  titulo: string
  items: Item[]
  /** Posiciones a destacar en lugar de las mayores. */
  resaltar?: number[]
  tono?: Tono
  /** Clase de alto del área de las barras. */
  alto?: string
}) {
  const largos = proporciones(items.map((i) => i.valor))
  const destacadas = new Set(resaltar ?? indicesMayores(items.map((i) => i.valor)))
  return (
    <div role="img" aria-label={ariaBarras(titulo, items)}>
      <div
        aria-hidden
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item, i) => {
          const destacada = destacadas.has(i)
          return (
            <div
              key={item.etiqueta}
              data-destacada={destacada || undefined}
              className="flex flex-col items-center gap-1.5"
            >
              <span className={cx('text-detalle font-semibold', destacada && 'text-texto')}>
                {item.valor}
              </span>
              <svg className={cx('w-full max-w-10', alto)}>
                <rect width="100%" height="100%" rx={6} className="fill-neutro-bg" />
                {largos[i] > 0 && (
                  <rect
                    y={`${(1 - largos[i]) * 100}%`}
                    width="100%"
                    height={`${largos[i] * 100}%`}
                    rx={6}
                    className={destacada ? RELLENO[tono] : 'fill-barra-apagada'}
                  >
                    <title>{`${item.etiqueta}: ${item.valor}`}</title>
                  </rect>
                )}
              </svg>
              {/* Entre 1024 y 1280px las columnas son angostas: más chico, para que los días no se toquen. */}
              <span
                className={cx('text-detalle lg:max-xl:text-[11px]', destacada && 'font-semibold text-texto')}
              >
                {item.etiqueta}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
