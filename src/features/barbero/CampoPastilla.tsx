import { useId, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cx } from '../../components/ui'

type CampoPastillaProps = Omit<ComponentPropsWithRef<'input'>, 'className' | 'prefix'> & {
  label: string
  /** Ícono adentro, a la izquierda (decorativo). */
  icono?: ReactNode
  /** "Obligatorio" (coral) u "Opcional" (apagado), a la derecha de la etiqueta. */
  requisito?: 'obligatorio' | 'opcional'
  /** Deja la etiqueta solo para lectores de pantalla (ej. el buscador). */
  ocultarLabel?: boolean
  /** Mensaje de error: marca el campo como inválido. */
  error?: string
  className?: string
}

/**
 * Campo en pastilla del panel (diseño: buscador de Clientes y campos de Nuevo gasto): 52px, ícono adentro y etiqueta
 * arriba. Compatible con react-hook-form: <CampoPastilla label="Concepto" {...register('descripcion')} />.
 */
export function CampoPastilla({
  label,
  icono,
  requisito,
  ocultarLabel = false,
  error,
  className,
  id: idProp,
  ...nativas
}: CampoPastillaProps) {
  const idAuto = useId()
  const id = idProp ?? idAuto
  const idError = `${id}-error`

  return (
    <div className={cx('flex flex-col gap-2', className)}>
      <div className={cx('flex items-baseline justify-between gap-3', ocultarLabel && 'sr-only')}>
        <label htmlFor={id} className="text-sm font-semibold text-texto">
          {label}
          {/* El "Opcional" de la derecha es visual: para lectores de pantalla va en el nombre del campo. */}
          {requisito === 'opcional' && <span className="sr-only"> (opcional)</span>}
        </label>
        {requisito && (
          <span
            aria-hidden
            className={cx(
              'text-[11px] font-semibold',
              requisito === 'obligatorio' ? 'text-aviso' : 'text-apagado',
            )}
          >
            {requisito === 'obligatorio' ? 'Obligatorio' : 'Opcional'}
          </span>
        )}
      </div>
      <div
        className={cx(
          'flex min-h-[52px] w-full items-center gap-3 rounded-full border bg-superficie px-5 transition',
          'focus-within:border-texto has-disabled:opacity-60',
          error ? 'border-aviso' : 'border-borde',
        )}
      >
        {icono && (
          <span aria-hidden className="shrink-0 text-apagado">
            {icono}
          </span>
        )}
        <input
          {...nativas}
          id={id}
          aria-required={requisito === 'obligatorio' || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? idError : undefined}
          className="min-w-0 flex-1 self-stretch bg-transparent text-[15px] text-texto outline-none placeholder:text-apagado"
        />
      </div>
      {error && (
        <p id={idError} className="text-[13px] font-medium text-aviso">
          {error}
        </p>
      )}
    </div>
  )
}
