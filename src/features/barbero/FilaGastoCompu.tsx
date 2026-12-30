import { createElement, type ReactNode } from 'react'
import { cx, ICON_PROPS } from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { iconoCategoria } from './categoriasGasto'
import { IconoChevronDerecha } from './iconos'
import { Mosaico } from './Mosaico'

type FilaGastoCompuProps = {
  nombre: string
  categoria: string
  /** Lo que sigue a la categoría: proveedor, fecha o vencimiento. */
  detalles: string[]
  monto: number
  /** Estado de un fijo, debajo del monto. */
  estado?: ReactNode
  /** Nombre del botón para lectores de pantalla. */
  etiqueta: string
  onAbrir: () => void
}

/** Fila de un gasto en las columnas de Mis gastos (compu): ícono de la categoría, nombre, datos y monto. */
export function FilaGastoCompu({
  nombre,
  categoria,
  detalles,
  monto,
  estado,
  etiqueta,
  onAbrir,
}: FilaGastoCompuProps) {
  return (
    <button
      type="button"
      onClick={onAbrir}
      aria-label={etiqueta}
      className={cx(
        'flex min-h-[68px] w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-neutro-bg',
        'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-texto',
      )}
    >
      <Mosaico className="size-10 bg-neutro-bg text-crema">
        {createElement(iconoCategoria(categoria), ICON_PROPS)}
      </Mosaico>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[15px] font-semibold text-texto">{nombre}</span>
        <span className="text-xs text-apagado">
          <span className="font-semibold text-oro-texto">{categoria}</span>
          {detalles.map((detalle) => ` · ${detalle}`).join('')}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-base font-bold text-texto">{formatoPrecio(monto)}</span>
        {estado}
      </span>
      <IconoChevronDerecha size={18} className="shrink-0 text-barra-apagada" />
    </button>
  )
}
