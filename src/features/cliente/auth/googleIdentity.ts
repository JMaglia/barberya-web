const URL_SCRIPT = 'https://accounts.google.com/gsi/client'

let cargando: Promise<GoogleIdentity> | null = null

/** Client id de Google (VITE_GOOGLE_CLIENT_ID). Vacío = Google no está configurado en este entorno. */
export function googleClientId(): string | null {
  const id = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim()
  return id ? id : null
}

/** Carga Google Identity Services una sola vez, recién cuando se necesita (solo en /ingresar). */
export function cargarGoogleIdentity(): Promise<GoogleIdentity> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id)
  if (!cargando) {
    cargando = new Promise<GoogleIdentity>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = URL_SCRIPT
      script.async = true
      script.defer = true
      script.onload = () => {
        const gis = window.google?.accounts?.id
        if (gis) resolve(gis)
        else reject(new Error('Google Identity Services no quedó disponible'))
      }
      script.onerror = () => {
        script.remove()
        reject(new Error('No se pudo cargar Google Identity Services'))
      }
      document.head.appendChild(script)
    }).catch((error: unknown) => {
      // Si falló (ej. sin conexión), el próximo intento vuelve a probar.
      cargando = null
      throw error
    })
  }
  return cargando
}

/** Tema del botón de Google según el nuestro: oscuro por defecto, claro si lo pide el sistema o <html data-tema>. */
export function temaBotonGoogle(): 'filled_black' | 'outline' {
  const tema = document.documentElement.dataset.tema
  if (tema === 'claro') return 'outline'
  if (tema === 'oscuro') return 'filled_black'
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'outline' : 'filled_black'
}
