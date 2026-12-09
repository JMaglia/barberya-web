// Con test.globals, Testing Library limpia el DOM sola después de cada test.
import '@testing-library/jest-dom/vitest'

// jsdom no implementa showModal/close de <dialog>: alcanza con abrirlo y cerrarlo (sin foco atrapado ni backdrop).
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
}
