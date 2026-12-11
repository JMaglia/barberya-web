import { useEffect, useState } from 'react'

/** El valor, pero recién cuando deja de cambiar por `ms` (debounce): para no pedir una búsqueda por tecla. */
export function useValorDiferido<T>(valor: T, ms = 300): T {
  const [diferido, setDiferido] = useState(valor)

  useEffect(() => {
    const id = setTimeout(() => setDiferido(valor), ms)
    return () => clearTimeout(id)
  }, [valor, ms])

  return diferido
}
