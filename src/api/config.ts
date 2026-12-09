const base = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

/** Arma la URL completa de un path de la API (ej. `/api/v1/me`). */
export function apiUrl(path: string): string {
  return base + path
}
