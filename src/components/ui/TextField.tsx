import { useId, type ComponentPropsWithRef } from 'react'
import { cx } from './cx'

type Comunes = {
  label: string
  /** Mensaje de error (ej. errors.email?.message). Marca el campo como inválido. */
  error?: string
  /** Ayuda debajo del campo. */
  hint?: string
}

type InputProps = Comunes & ComponentPropsWithRef<'input'> & { multiline?: false }
type TextareaProps = Comunes & ComponentPropsWithRef<'textarea'> & { multiline: true }

export type TextFieldProps = InputProps | TextareaProps

const campo =
  'w-full rounded-swatch border border-borde bg-superficie px-4 text-texto placeholder:text-apagado ' +
  'outline-none transition focus:border-texto disabled:opacity-60 ' +
  'aria-invalid:border-aviso'

/**
 * Campo de texto con label arriba. Compatible con react-hook-form: <TextField label="Mail" {...register('email')} />
 * (el ref viaja como prop, React 19). Con multiline renderiza un textarea.
 */
export function TextField(props: TextFieldProps) {
  const idAuto = useId()
  const { label, error, hint, className, id = idAuto } = props
  const idError = `${id}-error`
  const idHint = `${id}-hint`
  const describedBy = cx(error && idError, hint && !error && idHint) || undefined
  const aria = { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy }

  return (
    <div className={cx('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="text-sm font-semibold text-texto-suave">
        {label}
      </label>
      {props.multiline ? (
        <textarea
          rows={4}
          {...sinPropiasDelCampo(props)}
          {...aria}
          className={cx(campo, 'min-h-[110px] py-3')}
        />
      ) : (
        <input {...sinPropiasDelCampo(props)} {...aria} className={cx(campo, 'min-h-[50px]')} />
      )}
      {hint && !error && (
        <p id={idHint} className="text-detalle">
          {hint}
        </p>
      )}
      {error && (
        <p id={idError} className="text-[13px] font-medium text-aviso">
          {error}
        </p>
      )}
    </div>
  )
}

/** Saca las props del TextField y deja solo las del input/textarea nativo. */
function sinPropiasDelCampo<T extends TextFieldProps>(props: T) {
  const { label, error, hint, multiline, className, ...nativas } = props
  void [label, error, hint, multiline, className]
  return nativas
}
