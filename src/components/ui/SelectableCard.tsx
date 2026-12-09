import { useCallback, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from './cx'
import { useSelectableCardGroup } from './SelectableCardContext'

type SelectableCardProps = {
  value: string
  title: ReactNode
  subtitle?: ReactNode
  /** Por ejemplo un <Avatar />. */
  avatar?: ReactNode
  disabled?: boolean
  className?: string
}

/** Tarjeta elegible (ej. barbero o servicio). Va dentro de un SelectableCardGroup. */
export function SelectableCard({
  value,
  title,
  subtitle,
  avatar,
  disabled = false,
  className,
}: SelectableCardProps) {
  const grupo = useSelectableCardGroup()
  const elegida = grupo.value === value
  const { register } = grupo

  const ref = useCallback(
    (el: HTMLDivElement | null) => {
      register(value, el, disabled)
      return () => register(value, null, disabled)
    },
    [register, value, disabled],
  )

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        grupo.move(value, 1)
        break
      case 'ArrowUp':
      case 'ArrowLeft':
        grupo.move(value, -1)
        break
      case 'Home':
        grupo.move(value, 'first')
        break
      case 'End':
        grupo.move(value, 'last')
        break
      case ' ':
      case 'Enter':
        if (!disabled) grupo.select(value)
        break
      default:
        return
    }
    e.preventDefault()
  }

  return (
    <div
      ref={ref}
      role="radio"
      aria-checked={elegida}
      aria-disabled={disabled || undefined}
      tabIndex={!disabled && grupo.focusValue === value ? 0 : -1}
      onClick={() => !disabled && grupo.select(value)}
      onKeyDown={onKeyDown}
      className={cx(
        'flex items-center gap-3 rounded-tarjeta border-2 p-4 text-left transition outline-none',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
        elegida ? 'border-oro bg-oro-sel-bg' : 'border-borde bg-superficie',
        disabled ? 'cursor-not-allowed border-dashed border-borde-fuerte opacity-60' : 'cursor-pointer',
        !disabled && !elegida && 'hover:border-borde-fuerte',
        className,
      )}
    >
      {avatar}
      <div className="min-w-0 flex-1">
        <div className="truncate font-bold text-texto">{title}</div>
        {subtitle && <div className="truncate text-detalle">{subtitle}</div>}
      </div>
      <span
        aria-hidden
        className={cx(
          'size-[22px] shrink-0 rounded-full transition-[border-width]',
          elegida ? 'border-[7px] border-oro' : 'border-2 border-control-vacio',
        )}
      />
    </div>
  )
}
