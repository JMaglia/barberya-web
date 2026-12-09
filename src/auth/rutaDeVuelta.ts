/** Solo paths internos: evita que `?volver=https://otro.sitio` sirva para redirigir afuera. */
export function rutaDeVueltaSegura(volver: string | null): string | null {
  if (!volver || !volver.startsWith('/') || volver.startsWith('//') || volver.startsWith('/\\')) return null
  return volver
}

export function rutaEntrar(volver: string): string {
  return `/entrar?volver=${encodeURIComponent(volver)}`
}
