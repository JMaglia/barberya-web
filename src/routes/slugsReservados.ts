/**
 * Copia de SlugsReservados.java (barberya-api). El link público de una barbería es /{slug} y comparte espacio con
 * las rutas del front y del backend. Si se suma uno acá, sumarlo también en el backend (y al revés).
 */
const RESERVADOS = new Set([
  // Backend e infraestructura
  'api', 'admin', 'login', 'logout', 'registro', 'registrarse', 'app', 'www', 'public', 'auth', 'me',
  'static', 'assets', 'swagger-ui',
  // Rutas del front
  'inicio', 'panel', 'agenda', 'clientes', 'gastos', 'estadisticas', 'configuracion', 'perfil', 'cuenta',
  'entrar', 'salir', 'recuperar', 'restablecer', 'verificar', 'google', 'reservar', 'reserva',
  'suscripcion', 'pagos', 'notificaciones', 'legal', 'blog', 'nosotros', 'mis-turnos', 'turnos',
  'barberia', 'barberias', 'servicios', 'ayuda', 'soporte', 'contacto', 'terminos', 'privacidad',
  'precios', 'planes', 'ingresar', 'completar-perfil', 'dev', 'mi-cuenta', 'landing',
])

export function esSlugReservado(slug: string): boolean {
  return RESERVADOS.has(slug.toLowerCase())
}
