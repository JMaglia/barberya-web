export type ChipVariant = 'disponible' | 'aviso' | 'neutro'

export const chipVariants: Record<ChipVariant, string> = {
  disponible: 'bg-disponible-bg text-disponible',
  aviso: 'bg-aviso-bg text-aviso',
  neutro: 'bg-neutro-bg text-texto',
}

export const chipBase =
  'inline-flex items-center gap-1.5 rounded-full px-3 py-[7px] text-[13px] font-semibold leading-none'
