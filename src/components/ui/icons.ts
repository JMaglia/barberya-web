/**
 * Íconos: usamos lucide-react (https://lucide.dev/icons). Tamaño 20px y trazo 1.8 en toda la app.
 *
 *   import { Calendar } from 'lucide-react'
 *   import { ICON_PROPS } from '../components/ui'
 *   <Calendar {...ICON_PROPS} aria-hidden />
 *
 * Los íconos van en color de texto (currentColor), nunca dorados. Si el ícono es lo único que tiene un botón,
 * el botón lleva aria-label.
 */
export const ICON_PROPS = { size: 20, strokeWidth: 1.8 } as const
