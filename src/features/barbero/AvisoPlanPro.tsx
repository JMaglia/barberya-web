import { Lock } from 'lucide-react'
import { Link } from 'react-router'
import { buttonClassName, EmptyState, ICON_PROPS } from '../../components/ui'
import { RUTA_ELEGIR_PLAN } from './suscripcion'

/**
 * En lugar del contenido cuando el backend responde 403 PLAN_INSUFICIENTE (`esPlanInsuficiente` de lib/errores): no es
 * un error para reintentar, es una función que el plan actual no incluye.
 */
export function AvisoPlanPro() {
  return (
    <EmptyState
      icon={<Lock {...ICON_PROPS} aria-hidden />}
      title="Esta función es del plan Pro"
      text="Tu plan actual no la incluye. Mirá qué trae cada plan."
      action={
        <Link to={RUTA_ELEGIR_PLAN} className={buttonClassName('primary')}>
          Ver planes
        </Link>
      }
    />
  )
}
