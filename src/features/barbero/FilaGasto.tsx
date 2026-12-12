import { ChevronRight, Receipt } from 'lucide-react'
import type { GastoResponse } from '../../api/types'
import { cx, ICON_PROPS } from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'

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
          'flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-neutro-bg',
          'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-texto',
        )}
      >
        <span
          aria-hidden
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-neutro-bg text-texto"
        >
          <Receipt {...ICON_PROPS} size={18} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium text-texto">{gasto.descripcion}</span>
          <span className="truncate text-detalle">{categoria}</span>
        </span>
        <span className="font-semibold text-texto">{formatoPrecio(gasto.monto)}</span>
        <ChevronRight {...ICON_PROPS} size={16} aria-hidden className="shrink-0 text-apagado" />
      </button>
    </li>
  )
}
