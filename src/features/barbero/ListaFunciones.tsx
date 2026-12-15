import { Check } from 'lucide-react'
import type { FuncionPlan } from '../../api/types'
import { ICON_PROPS } from '../../components/ui'
import { textosFunciones } from './suscripcion'

/** Lo que incluye un plan (Elegir plan y Mi plan). */
export function ListaFunciones({ funciones }: { funciones: readonly FuncionPlan[] }) {
  return (
    <ul aria-label="Qué incluye" className="flex flex-col gap-2">
      {textosFunciones(funciones).map((texto) => (
        <li key={texto} className="flex items-center gap-2">
          <Check {...ICON_PROPS} size={18} aria-hidden className="shrink-0" />
          {texto}
        </li>
      ))}
    </ul>
  )
}
