import { cx } from './cx'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full transition select-none ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto ' +
  'disabled:cursor-not-allowed disabled:opacity-50'

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    'min-h-[54px] px-[26px] bg-oro text-sobre-oro text-base font-bold ' +
    'shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_4px_12px_rgba(0,0,0,.3)] enabled:active:translate-y-px',
  secondary:
    'min-h-[50px] px-[22px] border border-borde-fuerte text-texto text-[15px] font-semibold enabled:hover:bg-neutro-bg',
  ghost: 'min-h-[44px] px-3 text-texto text-[15px] font-semibold enabled:hover:bg-neutro-bg',
}

/** Clases de un botón. Sirve para darle aspecto de botón a un <Link>. */
export function buttonClassName(variant: ButtonVariant = 'primary', fullWidth = false, className?: string) {
  return cx(base, buttonVariants[variant], fullWidth && 'w-full', className)
}
