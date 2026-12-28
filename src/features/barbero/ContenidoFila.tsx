import { ChevronRight, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx, ICON_PROPS } from '../../components/ui'

type ContenidoFilaProps = {
  icono: LucideIcon
  texto: string
  /** Línea chica debajo del texto. */
  bajada?: string
  /** Resumen a la derecha (ej. "2 servicios"). */
  detalle?: ReactNode
}

/** Ícono, texto, detalle y flecha de una fila-link (va adentro de un Link con `claseFila`). */
export function ContenidoFila({ icono: Icono, texto, bajada, detalle }: ContenidoFilaProps) {
  return (
    <>
      <Icono {...ICON_PROPS} aria-hidden className="shrink-0 text-apagado" />
      {/* En compu el texto va siempre en un renglón: si falta lugar, el que baja es el detalle. */}
      <span className={cx('flex min-w-0 flex-1 flex-col', !!detalle && !bajada && 'lg:flex-none')}>
        <span className="font-medium">{texto}</span>
        {bajada && <span className="text-detalle">{bajada}</span>}
      </span>
      {detalle && (
        <span className={cx('text-right text-detalle', !bajada && 'lg:min-w-0 lg:flex-1 lg:text-balance')}>
          {detalle}
        </span>
      )}
      <ChevronRight {...ICON_PROPS} size={16} aria-hidden className="shrink-0 text-apagado" />
    </>
  )
}
