/** Tema elegido en Ajustes. "sistema" sigue al celular (prefers-color-scheme, en src/styles/index.css). */
export type Tema = 'oscuro' | 'claro' | 'sistema'

/** También la lee el script de index.html, que aplica el tema antes de pintar: si cambia acá, cambiarla allá. */
export const CLAVE_TEMA = 'barberya-tema'

/** El tema guardado en este dispositivo; "sistema" si no hay, si no se conoce o si no se puede leer. */
export function leerTema(): Tema {
  try {
    const guardado = localStorage.getItem(CLAVE_TEMA)
    return guardado === 'oscuro' || guardado === 'claro' ? guardado : 'sistema'
  } catch {
    return 'sistema'
  }
}

/** Aplica el tema y lo guarda. Si no se puede guardar (ej. almacenamiento bloqueado), vale hasta recargar. */
export function guardarTema(tema: Tema) {
  const html = document.documentElement
  if (tema === 'sistema') delete html.dataset.tema
  else html.dataset.tema = tema
  try {
    if (tema === 'sistema') localStorage.removeItem(CLAVE_TEMA)
    else localStorage.setItem(CLAVE_TEMA, tema)
  } catch {
    // Sin almacenamiento, el tema ya quedó aplicado en esta visita.
  }
}
