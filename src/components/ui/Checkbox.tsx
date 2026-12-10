import { useId, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cx } from './cx'

type CheckboxProps = Omit<ComponentPropsWithRef<'input'>, 'type'> & {
  label: ReactNode
}

/**
 * Casilla con su texto al lado; todo el renglón es tocable (44px de alto). Compatible con react-hook-form:
 * <Checkbox label="Mantener sesión iniciada" {...register('mantenerSesion')} />
 */
export function Checkbox({ label, className, id: idProp, ...nativas }: CheckboxProps) {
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
      <input
        {...nativas}
        id={id}
        type="checkbox"
        className={cx(
          'size-5 shrink-0 cursor-pointer accent-texto',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
        )}
      />
      {label}
    </label>
  )
}
