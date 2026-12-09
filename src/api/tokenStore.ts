/**
 * El access token vive solo en memoria (nunca en localStorage ni sessionStorage). Al recargar la página se pierde
 * y se recupera con POST /auth/refresh, que usa la cookie httpOnly.
 */
let token: string | null = null

const alCerrarSesion = new Set<() => void>()

export function getToken(): string | null {
  return token
}

export function setToken(nuevo: string): void {
  token = nuevo
}

export function clearToken(): void {
  token = null
}

/** Se llama cuando la sesión ya no se puede recuperar (falló el refresh). Devuelve la función para desuscribirse. */
export function onSesionCerrada(listener: () => void): () => void {
  alCerrarSesion.add(listener)
  return () => {
    alCerrarSesion.delete(listener)
  }
}

export function cerrarSesionLocal(): void {
  token = null
  alCerrarSesion.forEach((listener) => listener())
}
