import { createContext, useContext } from 'react'

export type SelectableCardGroupValue = {
  value: string | null
  /** Valor que recibe el foco con Tab (el elegido o, si no hay, el primero habilitado). */
  focusValue: string | null
  select: (value: string) => void
  move: (from: string, delta: 1 | -1 | 'first' | 'last') => void
  register: (value: string, element: HTMLElement | null, disabled: boolean) => void
}

export const SelectableCardGroupContext = createContext<SelectableCardGroupValue | null>(null)

export function useSelectableCardGroup() {
  const ctx = useContext(SelectableCardGroupContext)
  if (!ctx) throw new Error('SelectableCard va dentro de un SelectableCardGroup')
  return ctx
}
