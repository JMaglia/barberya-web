import { api } from '../../api/client'
import type {
  BarberiaPublicaResponse,
  DisponibilidadResponse,
  FranjaHoraria,
  MiTurnoResponse,
  PaginaResponse,
  ReservarTurnoRequest,
  ServicioPublicoResponse,
  TurnoClienteResponse,
} from '../../api/types'

const publica = (slug: string) => `/api/v1/public/barberias/${encodeURIComponent(slug)}`

export const clienteApi = {
  /** Datos públicos de la barbería (no hace falta sesión). 404 si no existe. */
  barberiaPublica: (slug: string) => api.get<BarberiaPublicaResponse>(publica(slug), { auth: false }),

  /** Servicios activos. */
  servicios: (slug: string) =>
    api.get<ServicioPublicoResponse[]>(`${publica(slug)}/servicios`, { auth: false }),

  /** Franjas de atención de la semana (un día puede tener varias, y pueden solaparse). */
  horarios: (slug: string) => api.get<FranjaHoraria[]>(`${publica(slug)}/horarios`, { auth: false }),

  /** Horarios libres de un servicio. `desde` y `hasta`: "YYYY-MM-DD" en la zona de la barbería, hasta 14 días. */
  disponibilidad: (slug: string, servicioId: number, desde: string, hasta: string) => {
    const query = new URLSearchParams({ servicioId: String(servicioId), desde, hasta })
    return api.get<DisponibilidadResponse>(`${publica(slug)}/disponibilidad?${query.toString()}`, {
      auth: false,
    })
  },

  /** Reserva un turno (cliente logueado con perfil completo). 201 con el turno ya confirmado. */
  reservar: (slug: string, datos: ReservarTurnoRequest) =>
    api.post<TurnoClienteResponse>(`/api/v1/barberias/${encodeURIComponent(slug)}/turnos`, datos),

  /**
   * Turnos del cliente. `proximos`: confirmados desde ahora, el más cercano primero. `pasados`: el resto
   * (completados, cancelados y ausentes), el más nuevo primero. `size` hasta 50.
   */
  misTurnos: (alcance: 'proximos' | 'pasados', page = 0, size = 50) => {
    const query = new URLSearchParams({ alcance, page: String(page), size: String(size) })
    return api.get<PaginaResponse<MiTurnoResponse>>(`/api/v1/mis-turnos?${query.toString()}`)
  },

  /** Archivo .ics del turno. Pide token: un link directo no sirve. */
  calendarioIcs: (id: number) => api.blob(`/api/v1/mis-turnos/${id}/calendario.ics`),

  /** Cancela un turno propio. 409 FUERA_DE_PLAZO o NO_CANCELABLE. */
  cancelar: (id: number) => api.post<TurnoClienteResponse>(`/api/v1/mis-turnos/${id}/cancelar`),
}
