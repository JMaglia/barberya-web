/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base de la API. Vacío = mismo origen (proxy de Vite en desarrollo). */
  readonly VITE_API_URL?: string
  /** Client id de OAuth de Google (Google Identity Services). Vacío = el botón de Google se muestra deshabilitado. */
  readonly VITE_GOOGLE_CLIENT_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

/** Lo mínimo de Google Identity Services (https://accounts.google.com/gsi/client) que usa /ingresar. */
interface GoogleIdentity {
  initialize(config: {
    client_id: string
    callback: (respuesta: { credential: string }) => void
    ux_mode?: 'popup' | 'redirect'
    auto_select?: boolean
    cancel_on_tap_outside?: boolean
  }): void
  renderButton(
    contenedor: HTMLElement,
    opciones: {
      type?: 'standard' | 'icon'
      theme?: 'outline' | 'filled_blue' | 'filled_black'
      size?: 'large' | 'medium' | 'small'
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
      shape?: 'rectangular' | 'pill' | 'circle' | 'square'
      logo_alignment?: 'left' | 'center'
      width?: number
      locale?: string
    },
  ): void
  cancel(): void
}

interface Window {
  google?: { accounts?: { id?: GoogleIdentity } }
}
