import { cx } from '../../components/ui'
import type { Tono, Variacion as DatosVariacion } from './estadisticas'

const COLOR: Record<Tono, string> = {
  mejora: 'text-disponible',
  empeora: 'text-aviso',
  igual: 'text-apagado',
}

/**
 * "▲ +12%" en verde si mejora, en coral si empeora; el triángulo marca si sube o baja. Sin datos del mes anterior,
 * no muestra nada.
 */
export function Variacion({ datos, className }: { datos: DatosVariacion | null; className?: string }) {
  if (!datos) return null
  const palabra = datos.porcentaje > 0 ? 'sube' : 'baja'
  return (
    <span
      className={cx('inline-flex items-center gap-1 text-xs font-semibold', COLOR[datos.tono], className)}
    >
      {datos.porcentaje !== 0 && (
        <svg
          aria-hidden
          viewBox="0 0 10 10"
          className={cx('size-2 fill-current', datos.porcentaje < 0 && 'rotate-180')}
        >
          <path d="M5 1l4 8H1z" />
        </svg>
      )}
      <span aria-hidden>{datos.texto}</span>
      <span className="sr-only">
        {datos.porcentaje === 0
          ? 'igual que el mes anterior'
          : `${palabra} ${Math.abs(datos.porcentaje)}% respecto del mes anterior`}
      </span>
    </span>
  )
}
