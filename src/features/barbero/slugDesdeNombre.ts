import { esSlugReservado } from '../../routes/slugsReservados'

/** Igual que SlugGenerador del backend: largo 3 a 50, minúsculas, números y guiones simples. */
export const SLUG_LARGO_MIN = 3
export const SLUG_LARGO_MAX = 50
export const SLUG_FORMATO = /^[a-z0-9]+(-[a-z0-9]+)*$/

const PREFIJO_CORTO = 'barberia-'

/**
 * Sugiere el link a partir del nombre, con las mismas reglas que SlugGenerador.base del backend:
 * "Peluquería Ñandú" → "peluqueria-nandu". Si queda corto o reservado le antepone "barberia-".
 * Con un nombre sin letras ni números devuelve "" (el campo queda para completar a mano).
 */
export function slugDesdeNombre(nombre: string): string {
  const sinTildes = nombre.normalize('NFD').replace(/\p{M}/gu, '')
  const slug = recortar(sinTildes.toLowerCase().replace(/[^a-z0-9]+/g, '-'), SLUG_LARGO_MAX)
  if (!slug) return ''
  if (slug.length < SLUG_LARGO_MIN || esSlugReservado(slug))
    return recortar(PREFIJO_CORTO + slug, SLUG_LARGO_MAX)
  return slug
}

/** Trunca y saca los guiones de los extremos. */
function recortar(slug: string, largo: number): string {
  return slug.slice(0, largo).replace(/^-+|-+$/g, '')
}
