import { formatoPrecio } from '../../lib/formatoPrecio'
import type { IngresoDia } from './estadisticas'
import { ariaIngresos, indiceMayor, LIENZO_LINEA, puntosLinea } from './graficos'

/**
 * Ingresos por día del mes: la línea es dorada (lo único dorado del gráfico), con el mejor día marcado. El SVG se
 * estira al ancho; los trazos no se deforman (non-scaling-stroke) y el punto va en HTML para quedar redondo.
 */
export function GraficoLinea({ ingresos }: { ingresos: IngresoDia[] }) {
  const { ancho, alto, margen } = LIENZO_LINEA
  const { puntos, d } = puntosLinea(ingresos.map((i) => i.monto))
  const mayor = indiceMayor(ingresos.map((i) => i.monto))
  const ultimo = ingresos.at(-1)?.dia ?? 0
  const franja = ancho / Math.max(1, ingresos.length)

  return (
    <figure role="img" aria-label={ariaIngresos(ingresos)} className="flex flex-col gap-2">
      <div aria-hidden className="relative h-36">
        <svg
          viewBox={`0 0 ${ancho} ${alto}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          <line
            x1={0}
            y1={alto - margen}
            x2={ancho}
            y2={alto - margen}
            className="stroke-borde"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={d}
            fill="none"
            className="stroke-oro"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          {ingresos.map((ingreso, i) => (
            <rect
              key={ingreso.fecha}
              x={Math.max(0, puntos[i].x - franja / 2)}
              y={0}
              width={franja}
              height={alto}
              fill="transparent"
            >
              <title>{`Día ${ingreso.dia}: ${formatoPrecio(ingreso.monto)}`}</title>
            </rect>
          ))}
        </svg>
        {mayor !== null && (
          <span
            className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-texto ring-2 ring-superficie-solida"
            style={{
              left: `${(puntos[mayor].x / ancho) * 100}%`,
              top: `${(puntos[mayor].y / alto) * 100}%`,
            }}
          />
        )}
      </div>
      <div aria-hidden className="flex justify-between text-detalle">
        <span>1</span>
        <span>15</span>
        <span>{ultimo}</span>
      </div>
    </figure>
  )
}
