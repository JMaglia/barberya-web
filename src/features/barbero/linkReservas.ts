/**
 * Link público de la barbería (`origin/slug`) y cómo copiarlo o compartirlo. Con `compartirComo` (el nombre de la
 * barbería) arma el texto del mensaje.
 */
export function linkReservas(slug: string, compartirComo?: string) {
  const link = `${window.location.origin}/${slug}`
  const mensaje = compartirComo ? `Reservá tu turno en ${compartirComo}: ${link}` : link

  return {
    link,
    /** Sin el protocolo, para mostrarlo. */
    linkVisible: `${window.location.host}/${slug}`,
    mensaje,
    puedeCompartirNativo: typeof navigator.share === 'function',
    /** Devuelve si se pudo copiar. */
    async copiar() {
      try {
        await navigator.clipboard.writeText(link)
        return true
      } catch {
        return false
      }
    },
    async compartir() {
      try {
        await navigator.share({ title: compartirComo, text: mensaje, url: link })
      } catch {
        // Cerró el menú de compartir (AbortError) o el navegador no pudo: no hay nada que avisar.
      }
    },
  }
}

export const MENSAJE_NO_SE_COPIO = 'No pudimos copiarlo. Mantené apretado el link para copiarlo a mano.'
