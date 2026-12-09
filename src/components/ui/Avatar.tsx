import { cx } from './cx'

export type AvatarSize = 'sm' | 'md' | 'lg'

const tamaños: Record<AvatarSize, string> = {
  sm: 'size-9 text-[13px]',
  md: 'size-12 text-base',
  lg: 'size-16 text-xl',
}

type AvatarProps = {
  /** Nombre de la persona: alt de la imagen y fuente de las iniciales. */
  name: string
  src?: string
  size?: AvatarSize
  /** Anillo dorado (seleccionado). */
  ring?: boolean
  className?: string
}

function iniciales(nombre: string) {
  const partes = nombre.trim().split(/\s+/).filter(Boolean)
  return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? (partes.at(-1)?.[0] ?? '') : '')).toUpperCase()
}

/** Foto circular o iniciales sobre superficie sólida. */
export function Avatar({ name, src, size = 'md', ring = false, className }: AvatarProps) {
  const clases = cx(
    'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-superficie-solida',
    'font-titulo font-semibold text-texto border border-borde',
    tamaños[size],
    ring && 'ring-2 ring-oro ring-offset-2 ring-offset-fondo',
    className,
  )
  if (src) return <img src={src} alt={name} className={cx(clases, 'object-cover')} />
  return (
    <span role="img" aria-label={name} className={clases}>
      <span aria-hidden>{iniciales(name)}</span>
    </span>
  )
}
