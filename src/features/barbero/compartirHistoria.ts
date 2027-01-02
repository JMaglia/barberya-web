/**
 * Si conviene abrir el menú de compartir con la imagen. Chrome de compu también dice que puede, pero ahí no está
 * Instagram: por eso se pide pantalla táctil.
 */
export function puedeCompartirArchivo(archivo: File): boolean {
  const tactil = window.matchMedia?.('(pointer: coarse)')?.matches ?? false
  return (
    tactil && typeof navigator.share === 'function' && (navigator.canShare?.({ files: [archivo] }) ?? false)
  )
}

/** Abre el menú de compartir con la imagen o, si no se puede, la descarga. */
export async function compartirODescargar(archivo: File): Promise<void> {
  if (!puedeCompartirArchivo(archivo)) return descargar(archivo)
  try {
    // Solo el archivo: con texto o link, algunas apps descartan la imagen.
    await navigator.share({ files: [archivo] })
  } catch (error) {
    // Cerró el menú, o ya estaba abierto: no hay nada que hacer. Si el navegador no pudo, que al menos tenga la imagen.
    const nombre = error instanceof Error || error instanceof DOMException ? error.name : ''
    if (nombre !== 'AbortError' && nombre !== 'InvalidStateError') descargar(archivo)
  }
}

function descargar(archivo: File) {
  const url = URL.createObjectURL(archivo)
  const link = document.createElement('a')
  link.href = url
  link.download = archivo.name
  link.click()
  // Con tiempo para que el navegador empiece a bajarla.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
