export type ChipVariant = 'disponible' | 'aviso' | 'neutro' | 'oro'

export const chipVariants: Record<ChipVariant, string> = {
  disponible: 'bg-disponible-bg text-disponible',
  aviso: 'bg-aviso-bg text-aviso',
  neutro: 'bg-neutro-bg text-texto',
  /** Lo que está pasando ahora (ej. "En curso"): el dorado de lo seleccionado. */
  oro: 'bg-oro text-sobre-oro',
}

export const chipBase =
  'inline-flex items-center gap-1.5 rounded-full px-3 py-[7px] text-[13px] font-semibold leading-none'
