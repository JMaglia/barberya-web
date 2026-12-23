import type { ReactNode } from 'react'
import { cx } from '../../components/ui'
import { IconoAgenda, IconoChevronAbajo } from './iconos'

type Opcion = { valor: string; texto: string }

type SelectorPastillaProps = {
  /** Nombre para lectores de pantalla (ej. "Período", "Mes"). */
  label: string
  valor: string
  opciones: Opcion[]
  onCambiar: (valor: string) => void
  /** Ícono a la izquierda; por defecto, el calendario. */
  icono?: ReactNode
}

/** "📅 Hoy ⌄": un select nativo con aspecto de pastilla (período de Mis gastos, mes de Estadísticas). */
export function SelectorPastilla({ label, valor, opciones, onCambiar, icono }: SelectorPastillaProps) {
  return (
    <div className="relative shrink-0">
      <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-texto">
        {icono ?? <IconoAgenda size={16} />}
      </span>
      <select
        aria-label={label}
        value={valor}
        onChange={(e) => onCambiar(e.target.value)}
        className={cx(
          'min-h-10 cursor-pointer appearance-none rounded-full border border-borde-fuerte bg-superficie py-1 pr-9 pl-9',
          'text-[13px] font-semibold text-texto',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
        )}
      >
        {opciones.map(({ valor: v, texto }) => (
          <option key={v} value={v}>
            {texto}
          </option>
        ))}
      </select>
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-apagado"
      >
        <IconoChevronAbajo size={16} />
      </span>
    </div>
  )
}
