import { api } from '../../api/client'
import type { BarberiaPublicaResponse } from '../../api/types'

export const clienteApi = {
  /** Datos públicos de la barbería (no hace falta sesión). 404 si no existe. */
  barberiaPublica: (slug: string) =>
    api.get<BarberiaPublicaResponse>(`/api/v1/public/barberias/${encodeURIComponent(slug)}`, { auth: false }),
}
