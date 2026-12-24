// Fecha de hoy en la muestra de la agenda.
const fecha = document.querySelector('[data-hoy]')
if (fecha) {
  const texto = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).format(
    new Date(),
  )
  fecha.textContent = texto.charAt(0).toUpperCase() + texto.slice(1)
}
