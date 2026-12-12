import { cx } from '../../components/ui'
import { ariaBarras, indiceMayor, proporciones } from './graficos'

type Item = { etiqueta: string; valor: number }

/** Barras horizontales con su cantidad (ej. servicios más pedidos). La mayor va en color texto. */
export function BarrasHorizontales({ titulo, items }: { titulo: string; items: Item[] }) {
  const largos = proporciones(items.map((i) => i.valor))
  const mayor = indiceMayor(items.map((i) => i.valor))
  return (
    <div role="img" aria-label={ariaBarras(titulo, items)}>
      <ul aria-hidden className="flex flex-col gap-3">
        {items.map((item, i) => (
          <li key={item.etiqueta} className="flex flex-col gap-1.5">
            <span className="flex justify-between gap-3 text-[15px]">
              <span className="truncate">{item.etiqueta}</span>
              <span className="font-semibold">{item.valor}</span>
            </span>
            <svg className="h-2 w-full">
              <rect width="100%" height="100%" rx={4} className="fill-neutro-bg" />
              <rect
                width={`${Math.max(largos[i] * 100, 2)}%`}
                height="100%"
                rx={4}
                className={cx(i === mayor ? 'fill-texto' : 'fill-apagado')}
              >
                <title>{`${item.etiqueta}: ${item.valor}`}</title>
              </rect>
            </svg>
          </li>
        ))}
      </ul>
    </div>
  )
}
