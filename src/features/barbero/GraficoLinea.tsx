import { useId } from 'react'
import { cx } from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'
import type { IngresoDia } from './estadisticas'
import { ariaIngresos, indiceMayor, LIENZO_LINEA, puntosLinea, textoMejorDia } from './graficos'

type GraficoLineaProps = {
  /** Los días con datos, desde el 1 (en el mes actual, hasta hoy). */
  ingresos: IngresoDia[]
  /** Días del mes: el ancho del eje. Si hay menos ingresos, la línea termina antes (en el día de hoy). */
  diasDelMes: number
}

/**
 * Ingresos por día del mes: línea dorada (lo único dorado del gráfico) con un área degradada debajo, y el mejor día
 * marcado con su monto. El SVG se estira al ancho; los trazos no se deforman (non-scaling-stroke) y el punto y la
 * etiqueta van en HTML para quedar redondos. En compu ocupa el alto que le deja la tarjeta de al lado.
 */
export function GraficoLinea({ ingresos, diasDelMes }: GraficoLineaProps) {
  const { ancho, alto, margen } = LIENZO_LINEA
  const { puntos, d, area } = puntosLinea(
    ingresos.map((i) => i.monto),
    LIENZO_LINEA,
    diasDelMes,
  )
  const mayor = indiceMayor(ingresos.map((i) => i.monto))
  const franja = ancho / Math.max(1, diasDelMes)
  // useId trae caracteres que no van en url(#...).
  const idDegradado = `degradado-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  const punto = mayor === null ? null : puntos[mayor]
  const izquierda = punto ? (punto.x / ancho) * 100 : 0

  return (
    <figure
      role="img"
      aria-label={ariaIngresos(ingresos)}
      className="flex flex-col gap-2 lg:max-h-[420px] lg:flex-1"
    >
      <div aria-hidden className="relative mt-7 h-32 lg:h-auto lg:min-h-52 lg:flex-1">
        <svg
          viewBox={`0 0 ${ancho} ${alto}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          <defs>
            <linearGradient id={idDegradado} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: 'var(--oro)', stopOpacity: 0.28 }} />
              <stop offset="1" style={{ stopColor: 'var(--oro)', stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          <line
            x1={0}
            y1={alto - margen}
            x2={ancho}
            y2={alto - margen}
            className="stroke-borde"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
          {area && <path d={area} fill={`url(#${idDegradado})`} stroke="none" />}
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
        {punto && mayor !== null && (
          <>
            <span
              className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-texto ring-2 ring-superficie-solida"
              style={{ left: `${izquierda}%`, top: `${(punto.y / alto) * 100}%` }}
            />
            <span
              data-testid="etiqueta-mejor-dia"
              className={cx(
                'pointer-events-none absolute -translate-y-[calc(100%+10px)] rounded-full bg-neutro-bg px-2.5 py-1',
                'text-xs font-semibold whitespace-nowrap text-texto',
                izquierda > 70 ? '-translate-x-full' : izquierda < 30 ? 'translate-x-0' : '-translate-x-1/2',
              )}
              style={{ left: `${izquierda}%`, top: `${(punto.y / alto) * 100}%` }}
            >
              {textoMejorDia(ingresos[mayor])}
            </span>
          </>
        )}
      </div>
      <div aria-hidden className="flex justify-between text-detalle">
        <span>1</span>
        <span>15</span>
        <span>{diasDelMes}</span>
      </div>
    </figure>
  )
}
