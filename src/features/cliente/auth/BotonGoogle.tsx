import { useEffect, useRef, useState } from 'react'
import { Button, Caption, Spinner } from '../../../components/ui'
import { cargarGoogleIdentity, googleClientId, temaBotonGoogle } from './googleIdentity'

type BotonGoogleProps = {
  /** Recibe el ID token de Google (credential), para mandarlo a POST /auth/google. */
  onCredential: (credential: string) => void
  /** true mientras se verifica el token con el backend. */
  ocupado?: boolean
}

/** Ancho máximo que acepta renderButton. */
const ANCHO_MAX = 400

/**
 * "Continuar con Google". Google solo entrega el ID token desde su propio botón, así que se usa el oficial
 * (renderButton), con el script cargado recién acá. Sin VITE_GOOGLE_CLIENT_ID queda deshabilitado.
 */
export function BotonGoogle({ onCredential, ocupado = false }: BotonGoogleProps) {
  const clientId = googleClientId()
  const contenedor = useRef<HTMLDivElement>(null)
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando')
  // Google guarda el callback del initialize: con la ref siempre llama al onCredential actual.
  const callback = useRef(onCredential)
  useEffect(() => {
    callback.current = onCredential
  }, [onCredential])

  useEffect(() => {
    if (!clientId) return
    let vigente = true
    cargarGoogleIdentity().then(
      (gis) => {
        const div = contenedor.current
        if (!vigente || !div) return
        gis.initialize({
          client_id: clientId,
          callback: (respuesta) => callback.current(respuesta.credential),
          ux_mode: 'popup',
          auto_select: false,
        })
        gis.renderButton(div, {
          type: 'standard',
          theme: temaBotonGoogle(),
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          logo_alignment: 'center',
          width: Math.min(ANCHO_MAX, div.offsetWidth || ANCHO_MAX),
          locale: 'es-419',
        })
        setEstado('listo')
      },
      () => vigente && setEstado('error'),
    )
    return () => {
      vigente = false
    }
  }, [clientId])

  if (!clientId) {
    return (
      <div className="flex flex-col items-center gap-2">
        <Button variant="secondary" fullWidth disabled iconLeft={<LogoGoogle />}>
          Continuar con Google
        </Button>
        <Caption>Google no está configurado en este entorno</Caption>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-2">
      {/* El iframe de Google no declara color-scheme: si la página es oscura, Chrome le pinta un fondo blanco opaco. */}
      <div
        ref={contenedor}
        className="flex min-h-[44px] w-full justify-center scheme-light"
        hidden={estado === 'error'}
      />
      {estado === 'cargando' && (
        <span className="text-apagado">
          <Spinner size={20} />
        </span>
      )}
      {estado === 'error' && <Caption>No pudimos cargar el botón de Google. Probá con tu mail.</Caption>}
      {ocupado && (
        <Caption className="inline-flex items-center gap-2">
          <Spinner size={14} /> Entrando con Google…
        </Caption>
      )}
    </div>
  )
}

/** La G de Google en el color del texto (sin los colores de la marca: este botón solo aparece deshabilitado). */
function LogoGoogle() {
  return (
    <svg viewBox="0 0 48 48" width={20} height={20} aria-hidden fill="currentColor">
      <path d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  )
}
