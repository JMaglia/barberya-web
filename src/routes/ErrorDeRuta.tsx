import { CircleAlert, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useRouteError } from 'react-router'
import { AppShell, Button, buttonClassName, EmptyState, ICON_PROPS, Spinner } from '../components/ui'
import { esErrorDeVersion, recargarUnaVez } from '../lib/actualizacion'
import { recargarPagina } from '../lib/recargarPagina'

/**
 * errorElement de la raíz. Si falló un chunk (hubo un deploy con la página abierta) recarga una vez, ya en la ruta a la
 * que se iba. Si no alcanza, o si es otro error, muestra el aviso.
 */
export function ErrorDeRuta() {
  const error = useRouteError()
  const deVersion = esErrorDeVersion(error)
  const [recargando, setRecargando] = useState(deVersion)

  useEffect(() => {
    if (deVersion) void recargarUnaVez().then((recarga) => setRecargando(recarga))
  }, [deVersion])

  if (recargando) {
    return (
      <AppShell className="text-texto">
        <div className="flex flex-1 items-center justify-center">
          <Spinner />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell className="text-texto">
      <div role="alert" className="flex flex-1 flex-col justify-center">
        <EmptyState
          {...contenido(deVersion)}
          action={
            <div className="flex flex-col gap-3">
              <Button fullWidth onClick={recargarPagina}>
                Recargar
              </Button>
              {/* <a> y no <Link>: carga la página de cero y sale del error. */}
              <a href="/" className={buttonClassName('secondary', true)}>
                Ir al inicio
              </a>
            </div>
          }
        />
      </div>
    </AppShell>
  )
}

function contenido(deVersion: boolean) {
  if (deVersion && navigator.onLine) {
    return {
      icon: <RefreshCw {...ICON_PROPS} />,
      title: 'Hay una versión nueva de BarberYA',
      text: 'Recargá la página para seguir.',
    }
  }
  const icon = <CircleAlert {...ICON_PROPS} />
  return deVersion
    ? { icon, title: 'No pudimos cargar la pantalla', text: 'Revisá tu conexión y probá de nuevo.' }
    : { icon, title: 'Algo salió mal', text: 'Recargá la página o volvé al inicio.' }
}
