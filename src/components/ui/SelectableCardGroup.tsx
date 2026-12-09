import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { cx } from './cx'
import { SelectableCardGroupContext } from './SelectableCardContext'

type SelectableCardGroupProps = {
  /** Valor elegido (controlado). null si no hay ninguno. */
  value: string | null
  onChange: (value: string) => void
  /** Nombre accesible del grupo, ej. "Elegí barbero". Si hay un título visible, usá aria-labelledby. */
  label?: string
  'aria-labelledby'?: string
  className?: string
  children: ReactNode
}

type Registro = { element: HTMLElement; disabled: boolean }

/**
 * Grupo de SelectableCard con comportamiento de radio: Tab entra al elegido, las flechas mueven y eligen,
 * Inicio/Fin van a los extremos y se saltean las deshabilitadas.
 */
export function SelectableCardGroup({
  value,
  onChange,
  label,
  className,
  children,
  ...aria
}: SelectableCardGroupProps) {
  const [registros, setRegistros] = useState<ReadonlyMap<string, Registro>>(new Map())

  const register = useCallback((valor: string, element: HTMLElement | null, disabled: boolean) => {
    setRegistros((actuales) => {
      const actual = actuales.get(valor)
      if (!element) {
        if (!actual) return actuales
        const nuevos = new Map(actuales)
        nuevos.delete(valor)
        return nuevos
      }
      if (actual?.element === element && actual.disabled === disabled) return actuales
      return new Map(actuales).set(valor, { element, disabled })
    })
  }, [])

  // Habilitadas en el orden del documento (no en el de registro).
  const habilitadas = useMemo(
    () =>
      [...registros.entries()]
        .filter(([, r]) => !r.disabled)
        .sort(([, a], [, b]) =>
          a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
        )
        .map(([v, r]) => ({ value: v, element: r.element })),
    [registros],
  )

  const select = useCallback((v: string) => onChange(v), [onChange])

  const move = useCallback(
    (desde: string, delta: 1 | -1 | 'first' | 'last') => {
      const lista = habilitadas
      if (lista.length === 0) return
      const i = lista.findIndex((x) => x.value === desde)
      let destino: number
      if (delta === 'first') destino = 0
      else if (delta === 'last') destino = lista.length - 1
      else destino = (Math.max(i, 0) + delta + lista.length) % lista.length
      const elegido = lista[destino]
      elegido.element.focus()
      onChange(elegido.value)
    },
    [habilitadas, onChange],
  )

  // Recibe el foco con Tab: la elegida o, si no hay, la primera habilitada.
  const focusValue =
    value !== null && habilitadas.some((x) => x.value === value) ? value : (habilitadas[0]?.value ?? null)

  const ctx = useMemo(
    () => ({ value, focusValue, select, move, register }),
    [value, focusValue, select, move, register],
  )

  return (
    <SelectableCardGroupContext value={ctx}>
      <div role="radiogroup" aria-label={label} {...aria} className={cx('flex flex-col gap-3', className)}>
        {children}
      </div>
    </SelectableCardGroupContext>
  )
}
