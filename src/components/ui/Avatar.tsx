import { cx } from './cx'

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg'

const tamaños: Record<AvatarSize, string> = {
  xs: 'size-8 text-[11px]',
  sm: 'size-9 text-[13px]',
  md: 'size-12 text-base',
  lg: 'size-16 text-xl',
}

export type AvatarTone = 'solido' | 'neutro' | 'barbero'

const tonos: Record<AvatarTone, string> = {
  solido: 'bg-superficie-solida text-texto border border-borde',
  /** Clientes en las listas del panel. */
  neutro: 'bg-neutro-bg text-texto',
  /** El barbero, en el encabezado del panel. */
  barbero: 'bg-avatar-bg text-avatar-texto',
}

type AvatarProps = {
  /** Nombre de la persona: alt de la imagen y fuente de las iniciales. */
  name: string
  src?: string
  size?: AvatarSize
  tone?: AvatarTone
  /** Anillo dorado (seleccionado). */
  ring?: boolean
  className?: string
}

function iniciales(nombre: string) {
  const partes = nombre.trim().split(/\s+/).filter(Boolean)
  return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? (partes.at(-1)?.[0] ?? '') : '')).toUpperCase()
}

/** Foto circular o iniciales. */
export function Avatar({ name, src, size = 'md', tone = 'solido', ring = false, className }: AvatarProps) {
  const clases = cx(
    'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full',
    'font-titulo font-semibold',
    tonos[tone],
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
