import { ChevronDown } from 'lucide-react'
import { useId, type ComponentPropsWithRef } from 'react'
import { cx } from './cx'
import { campo, errorCampo, etiquetaCampo } from './fieldStyles'
import { ICON_PROPS } from './icons'

type SelectFieldProps = ComponentPropsWithRef<'select'> & {
  label: string
  /** Mensaje de error. Marca el campo como inválido. */
  error?: string
  /** Ayuda debajo del campo. */
  hint?: string
}

/**
 * Lista desplegable con label arriba, con el mismo aspecto que TextField. Las opciones van como children
 * (<option>). Compatible con react-hook-form: <SelectField label="Zona" {...register('zona')}>…</SelectField>
 */
export function SelectField({
  label,
  error,
  hint,
  className,
  id: idProp,
  children,
  ...nativas
}: SelectFieldProps) {
  const idAuto = useId()
  const id = idProp ?? idAuto
  const idError = `${id}-error`
  const idHint = `${id}-hint`
  const describedBy = cx(error && idError, hint && !error && idHint) || undefined

  return (
    <div className={cx('flex flex-col gap-2', className)}>
      <label htmlFor={id} className={etiquetaCampo}>
        {label}
      </label>
      <div className="relative">
        <select
          {...nativas}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cx(campo, 'min-h-[50px] cursor-pointer appearance-none pr-11')}
        >
          {children}
        </select>
        <ChevronDown
          {...ICON_PROPS}
          size={18}
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-apagado"
        />
      </div>
      {hint && !error && (
        <p id={idHint} className="text-detalle">
          {hint}
        </p>
      )}
      {error && (
        <p id={idError} className={errorCampo}>
          {error}
        </p>
      )}
    </div>
  )
}
