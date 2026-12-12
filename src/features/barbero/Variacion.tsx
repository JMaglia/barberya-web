import { cx } from '../../components/ui'
import type { Tono, Variacion as DatosVariacion } from './estadisticas'

const COLOR: Record<Tono, string> = {
  mejora: 'text-disponible',
  empeora: 'text-aviso',
  igual: 'text-apagado',
}

/** "+12%" en verde si mejora, en rojo si empeora. Sin datos del mes anterior, no muestra nada. */
export function Variacion({ datos, className }: { datos: DatosVariacion | null; className?: string }) {
  if (!datos) return null
  const palabra = datos.porcentaje > 0 ? 'sube' : 'baja'
  return (
    <span className={cx('text-detalle font-semibold', COLOR[datos.tono], className)}>
      <span aria-hidden>{datos.texto}</span>
      <span className="sr-only">
        {datos.porcentaje === 0
          ? 'igual que el mes anterior'
          : `${palabra} ${Math.abs(datos.porcentaje)}% respecto del mes anterior`}
      </span>
    </span>
  )
}
