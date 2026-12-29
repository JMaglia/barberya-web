/** Recarga la página. Va en su propio archivo para poder simularla en los tests (jsdom no deja reemplazarla). */
export function recargarPagina() {
  window.location.reload()
}
