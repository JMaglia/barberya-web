/** Zonas horarias de Argentina (IANA). El backend acepta cualquier región IANA; por defecto, Buenos Aires. */
export const ZONAS_HORARIAS = [
  { id: 'America/Argentina/Buenos_Aires', nombre: 'Buenos Aires' },
  { id: 'America/Argentina/Catamarca', nombre: 'Catamarca' },
  { id: 'America/Argentina/Cordoba', nombre: 'Córdoba' },
  { id: 'America/Argentina/Jujuy', nombre: 'Jujuy' },
  { id: 'America/Argentina/La_Rioja', nombre: 'La Rioja' },
  { id: 'America/Argentina/Mendoza', nombre: 'Mendoza' },
  { id: 'America/Argentina/Rio_Gallegos', nombre: 'Río Gallegos' },
  { id: 'America/Argentina/Salta', nombre: 'Salta' },
  { id: 'America/Argentina/San_Juan', nombre: 'San Juan' },
  { id: 'America/Argentina/San_Luis', nombre: 'San Luis' },
  { id: 'America/Argentina/Tucuman', nombre: 'Tucumán' },
  { id: 'America/Argentina/Ushuaia', nombre: 'Ushuaia' },
] as const

export type ZonaId = (typeof ZONAS_HORARIAS)[number]['id']

export const IDS_ZONAS = ZONAS_HORARIAS.map((zona) => zona.id) as [ZonaId, ...ZonaId[]]

export const ZONA_POR_DEFECTO: ZonaId = 'America/Argentina/Buenos_Aires'

/** "Buenos Aires" para una zona de la lista; si no está, el id tal cual. */
export function nombreZona(id: string) {
  return ZONAS_HORARIAS.find((zona) => zona.id === id)?.nombre ?? id
}
