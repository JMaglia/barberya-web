import { cx } from './cx'

type SpinnerProps = {
  /** Diámetro en px. */
  size?: number
  /** Texto para lectores de pantalla. */
  label?: string
  className?: string
}

/** Rueda de carga. Toma el color del texto (currentColor). */
export function Spinner({ size = 20, label = 'Cargando', className }: SpinnerProps) {
  return (
    <span role="status" className={cx('inline-flex items-center justify-center', className)}>
      <span
        aria-hidden
        className="animate-spin rounded-full border-2 border-current border-r-transparent"
        style={{ width: size, height: size }}
      />
      <span className="sr-only">{label}</span>
    </span>
  )
}
