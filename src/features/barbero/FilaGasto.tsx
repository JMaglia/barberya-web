import type { GastoResponse } from '../../api/types'
import { cx } from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { IconoChevronDerecha, IconoDocumento } from './iconos'
import { Mosaico } from './Mosaico'

/** Fila de un gasto (Mis gastos e historial del proveedor): abre el detalle. */
export function FilaGasto({ gasto, onAbrir }: { gasto: GastoResponse; onAbrir: () => void }) {
  const categoria = gasto.categoria?.nombre ?? 'Sin categoría'
  return (
    <li>
      <button
        type="button"
        onClick={onAbrir}
        aria-label={`${gasto.descripcion}, ${categoria}, ${formatoPrecio(gasto.monto)}`}
        className={cx(
          'flex min-h-[68px] w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-neutro-bg',
          'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-texto',
        )}
      >
        <Mosaico className="size-10 bg-neutro-bg text-crema">
          <IconoDocumento />
        </Mosaico>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[15px] font-semibold text-texto">{gasto.descripcion}</span>
          <span className="truncate text-xs text-apagado">{categoria}</span>
        </span>
        <span className="shrink-0 text-base font-bold text-texto">{formatoPrecio(gasto.monto)}</span>
        <IconoChevronDerecha size={18} className="shrink-0 text-barra-apagada" />
      </button>
    </li>
  )
}
