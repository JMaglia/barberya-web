import { useId, type ComponentPropsWithRef } from 'react'
import { cx } from './cx'

type SwitchProps = Omit<ComponentPropsWithRef<'button'>, 'onChange' | 'type' | 'role' | 'children'> & {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label: string
  /** Deja el texto solo para lectores de pantalla (ej. en una lista donde ya se ve el nombre). */
  hideLabel?: boolean
}

/**
 * Interruptor prendido/apagado (role="switch"). Prendido es dorado: es "lo seleccionado".
 * <Switch label="Tomar reservas" checked={activo} onCheckedChange={setActivo} />
 */
export function Switch({
  checked,
  onCheckedChange,
  label,
  hideLabel = false,
  className,
  id: idProp,
  onClick,
  ...nativas
}: SwitchProps) {
  const idAuto = useId()
  const id = idProp ?? idAuto
  return (
    <label
      htmlFor={id}
      className={cx(
        'inline-flex min-h-11 cursor-pointer items-center gap-3 text-[15px] font-medium text-texto',
        'has-disabled:cursor-not-allowed has-disabled:opacity-60',
        className,
      )}
    >
      <span className={cx(hideLabel && 'sr-only')}>{label}</span>
      <button
        {...nativas}
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={(e) => {
          onClick?.(e)
          if (!e.defaultPrevented) onCheckedChange(!checked)
        }}
        className={cx(
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors',
          checked ? 'border-transparent bg-oro' : 'border-control-vacio bg-neutro-bg',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
          'cursor-pointer disabled:cursor-not-allowed',
        )}
      >
        <span
          aria-hidden
          className={cx(
            'absolute left-[3px] size-5 rounded-full transition-transform',
            checked ? 'translate-x-5 bg-sobre-oro' : 'translate-x-0 bg-apagado',
          )}
        />
      </button>
    </label>
  )
}
