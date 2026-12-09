import type { ComponentPropsWithRef } from 'react'
import { cx } from './cx'

type Padding = 'none' | 'sm' | 'md' | 'lg'

const paddings: Record<Padding, string> = { none: '', sm: 'p-3', md: 'p-4', lg: 'p-6' }

const base = 'block rounded-tarjeta border border-borde bg-superficie text-texto'

type CardDivProps = ComponentPropsWithRef<'div'> & { padding?: Padding; interactive?: false }
type CardButtonProps = ComponentPropsWithRef<'button'> & { padding?: Padding; interactive: true }

/** Tarjeta plana: superficie, borde finito y radio 18px. Con interactive es un <button>. */
export function Card(props: CardDivProps | CardButtonProps) {
  if (props.interactive) {
    const { padding = 'md', interactive: _i, className, type = 'button', ...resto } = props
    void _i
    return (
      <button
        type={type}
        className={cx(
          base,
          paddings[padding],
          'w-full text-left transition hover:border-borde-fuerte',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
          'disabled:cursor-not-allowed disabled:opacity-60',
          className,
        )}
        {...resto}
      />
    )
  }
  const { padding = 'md', interactive: _i, className, ...resto } = props
  void _i
  return <div className={cx(base, paddings[padding], className)} {...resto} />
}
