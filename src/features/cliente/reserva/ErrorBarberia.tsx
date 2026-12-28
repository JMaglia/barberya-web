import { CalendarX, SearchX, WifiOff } from 'lucide-react'
import { Link } from 'react-router'
import { esApiError, MENSAJE_RESERVAS_SUSPENDIDAS } from '../../../api/errors'
import { AppShell, Button, buttonClassName, EmptyState, ICON_PROPS } from '../../../components/ui'

type ErrorBarberiaProps = {
  error: unknown
  onReintentar?: () => void
}

/** Pantalla completa para un error al leer una barbería: 404, reservas suspendidas o cualquier otro (con reintento). */
export function ErrorBarberia({ error, onReintentar }: ErrorBarberiaProps) {
  return (
    <AppShell variant="page">
      <MensajeErrorBarberia error={error} onReintentar={onReintentar} />
    </AppShell>
  )
}

/** El mismo mensaje, para mostrar dentro de una pantalla. */
export function MensajeErrorBarberia({ error, onReintentar }: ErrorBarberiaProps) {
  if (esApiError(error) && error.status === 404) {
    return (
      <EmptyState
        icon={<SearchX {...ICON_PROPS} />}
        title="No encontramos esa barbería"
        text="Revisá el link que te pasaron."
        action={
          <Link to="/" className={buttonClassName('secondary')}>
            Ir al inicio
          </Link>
        }
      />
    )
  }
  if (esApiError(error) && error.esReservasSuspendidas) {
    return <EmptyState icon={<CalendarX {...ICON_PROPS} />} title={MENSAJE_RESERVAS_SUSPENDIDAS} />
  }
  return (
    <EmptyState
      icon={<WifiOff {...ICON_PROPS} />}
      title="No pudimos cargar los datos"
      text={esApiError(error) ? error.detail : 'Probá de nuevo en un rato.'}
      action={
        onReintentar && (
          <Button variant="secondary" onClick={onReintentar}>
            Reintentar
          </Button>
        )
      }
    />
  )
}
