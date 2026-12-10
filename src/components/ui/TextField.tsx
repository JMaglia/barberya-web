import { useId, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cx } from './cx'
import { campo, campoConPrefijo, errorCampo, etiquetaCampo, inputSinCaja } from './fieldStyles'

type Comunes = {
  label: string
  /** Mensaje de error (ej. errors.email?.message). Marca el campo como inválido. */
  error?: string
  /** Ayuda debajo del campo. */
  hint?: string
}

type InputProps = Comunes &
  ComponentPropsWithRef<'input'> & {
    multiline?: false
    /** Texto fijo adentro del campo, antes de lo que se escribe (ej. "barberya.app/"). */
    prefix?: ReactNode
  }
type TextareaProps = Comunes & ComponentPropsWithRef<'textarea'> & { multiline: true; prefix?: never }

export type TextFieldProps = InputProps | TextareaProps

/**
 * Campo de texto con label arriba. Compatible con react-hook-form: <TextField label="Mail" {...register('email')} />
 * (el ref viaja como prop, React 19). Con multiline renderiza un textarea; con prefix muestra un texto fijo adentro.
 */
export function TextField(props: TextFieldProps) {
  const idAuto = useId()
  const { label, error, hint, className, id = idAuto, prefix } = props
  const idError = `${id}-error`
  const idHint = `${id}-hint`
  const describedBy = cx(error && idError, hint && !error && idHint) || undefined
  const aria = { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy }

  return (
    <div className={cx('flex flex-col gap-2', className)}>
      <label htmlFor={id} className={etiquetaCampo}>
        {label}
      </label>
      {props.multiline ? (
        <textarea
          rows={4}
          {...sinPropiasDelCampo(props)}
          {...aria}
          className={cx(campo, 'min-h-[110px] py-3')}
        />
      ) : prefix ? (
        <div className={cx(campoConPrefijo, error ? 'border-aviso' : 'border-borde')}>
          <span aria-hidden className="shrink-0 text-apagado">
            {prefix}
          </span>
          <input {...sinPropiasDelCampo(props)} {...aria} className={inputSinCaja} />
        </div>
      ) : (
        <input {...sinPropiasDelCampo(props)} {...aria} className={cx(campo, 'min-h-[50px]')} />
      )}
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

/** Saca las props del TextField y deja solo las del input/textarea nativo. */
function sinPropiasDelCampo<T extends TextFieldProps>(props: T) {
  const { label, error, hint, multiline, className, prefix, ...nativas } = props
  void [label, error, hint, multiline, className, prefix]
  return nativas
}
