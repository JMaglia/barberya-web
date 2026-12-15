import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { esApiError, type ApiError } from '../api/errors'

/** 403 porque el plan de la barbería no incluye la función (no por falta de permisos): se ofrece el plan Pro. */
export function esPlanInsuficiente(error: unknown): boolean {
  return esApiError(error) && error.status === 403 && error.codigo === 'PLAN_INSUFICIENTE'
}

/**
 * Pasa un error de la API al formulario: marca los campos que vinieron en `errores` (solo los que existen en el
 * formulario) y deja `detail` como error general (`root`). Devuelve el ApiError para que la pantalla decida lo
 * propio de su caso por `status`/`codigo`. Si no es un ApiError, lo vuelve a tirar.
 */
export function aplicarErrorApi<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  campos: readonly Path<T>[],
): ApiError {
  if (!esApiError(error)) throw error
  let marcoCampos = false
  for (const [campo, mensaje] of Object.entries(error.errores)) {
    if ((campos as readonly string[]).includes(campo)) {
      setError(campo as Path<T>, { message: mensaje })
      marcoCampos = true
    }
  }
  // Si los errores ya quedaron en los campos, el general ("Revisá los datos ingresados") sobra.
  if (!marcoCampos) setError('root', { message: error.detail })
  return error
}
