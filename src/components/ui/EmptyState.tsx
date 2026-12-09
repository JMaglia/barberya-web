import type { ReactNode } from 'react'
import { cx } from './cx'

type EmptyStateProps = {
  /** Ícono de lucide, ej. <CalendarX {...ICON_PROPS} />. */
  icon?: ReactNode
  title: string
  text?: ReactNode
  /** Por ejemplo un <Button>. */
  action?: ReactNode
  className?: string
}

/** Pantalla o sección sin datos ("Todavía no tenés turnos"). */
export function EmptyState({ icon, title, text, action, className }: EmptyStateProps) {
  return (
    <div className={cx('flex flex-col items-center gap-3 px-4 py-10 text-center', className)}>
      {icon && (
        <div
          aria-hidden
          className="mb-1 inline-flex size-14 items-center justify-center rounded-full bg-neutro-bg text-texto"
        >
          {icon}
        </div>
      )}
      <h2 className="text-lg font-bold">{title}</h2>
      {text && <p className="max-w-[32ch] text-texto-suave">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
