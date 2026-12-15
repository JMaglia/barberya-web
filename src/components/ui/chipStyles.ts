export type ChipVariant = 'disponible' | 'aviso' | 'neutro' | 'oro'

export const chipVariants: Record<ChipVariant, string> = {
  disponible: 'bg-disponible-bg text-disponible',
  aviso: 'bg-aviso-bg text-aviso',
  neutro: 'bg-neutro-bg text-texto',
  /** Lo que está pasando ahora (ej. "En curso"): el dorado de lo seleccionado. */
  oro: 'bg-oro text-sobre-oro',
}

export type ChipSize = 'sm' | 'md'

const chipForma = 'inline-flex items-center gap-1.5 rounded-full font-semibold leading-none'

export const chipSizes: Record<ChipSize, string> = {
  sm: `${chipForma} px-2.5 py-1.5 text-xs/none`,
  md: `${chipForma} px-3 py-[7px] text-[13px]`,
}

export const chipBase = chipSizes.md
