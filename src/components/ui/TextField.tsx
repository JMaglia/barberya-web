import { Eye, EyeOff } from 'lucide-react'
import { useId, useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cx } from './cx'
import { campo, campoConPrefijo, errorCampo, etiquetaCampo, inputSinCaja } from './fieldStyles'
import { ICON_PROPS } from './icons'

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
 * Con type="password" suma el ojito para ver lo que se escribe.
 */
export function TextField(props: TextFieldProps) {
  const idAuto = useId()
  const [visible, setVisible] = useState(false)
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
      ) : props.type === 'password' ? (
        <div className="relative">
          <input
            {...sinPropiasDelCampo(props)}
            {...aria}
            type={visible ? 'text' : 'password'}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            // Edge trae su propio ojito: se oculta para no mostrar dos.
            className={cx(campo, 'min-h-[50px] pr-12! [&::-ms-reveal]:hidden')}
          />
          <button
            type="button"
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-controls={id}
            disabled={props.disabled}
            // Sin esto, el click le saca el foco al campo (y en el celular cierra el teclado).
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setVisible((v) => !v)}
            className="absolute inset-y-0 right-0 inline-flex w-12 items-center justify-center rounded-swatch text-apagado hover:text-texto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-texto"
          >
            {visible ? <EyeOff {...ICON_PROPS} aria-hidden /> : <Eye {...ICON_PROPS} aria-hidden />}
          </button>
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
