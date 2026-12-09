import type { ComponentPropsWithRef, ReactNode } from 'react'
import { buttonClassName, type ButtonVariant } from './buttonStyles'
import { Spinner } from './Spinner'

type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: ButtonVariant
  /** Muestra un spinner y deshabilita el botón. */
  loading?: boolean
  fullWidth?: boolean
  iconLeft?: ReactNode
  iconRight?: ReactNode
}

export function Button({
  variant = 'primary',
  loading = false,
  fullWidth = false,
  iconLeft,
  iconRight,
  disabled,
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClassName(variant, fullWidth, className)}
      {...props}
    >
      {loading ? <Spinner size={18} /> : iconLeft}
      {children}
      {!loading && iconRight}
    </button>
  )
}
