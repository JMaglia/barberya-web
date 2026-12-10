import { api } from '../../api/client'
import type {
  ActualizarBarberiaRequest,
  ActualizarServicioRequest,
  BarberiaCreadaResponse,
  BarberiaResponse,
  CrearBarberiaRequest,
  CrearServicioRequest,
  MensajeResponse,
  RecuperarRequest,
  RegistroRequest,
  RestablecerRequest,
  ServicioResponse,
  UsuarioResponse,
} from '../../api/types'

export const barberoApi = {
  /** 201 sin token: después hay que hacer login. 409 si el mail ya tiene cuenta. */
  registro: (datos: RegistroRequest) =>
    api.post<UsuarioResponse>('/api/v1/auth/registro', datos, { auth: false }),
  /** Siempre 200, exista o no el mail. */
  recuperar: (datos: RecuperarRequest) =>
    api.post<MensajeResponse>('/api/v1/auth/recuperar', datos, { auth: false }),
  /** 204. 400 sin errores por campo si el link no es válido o venció. */
  restablecer: (datos: RestablecerRequest) =>
    api.post<void>('/api/v1/auth/restablecer', datos, { auth: false }),
  /** 201. 409 si el link (slug) está en uso o reservado. */
  crearBarberia: (datos: CrearBarberiaRequest) =>
    api.post<BarberiaCreadaResponse>('/api/v1/barberias', datos),
  /** La barbería del token (barberiaId). */
  obtenerBarberia: () => api.get<BarberiaResponse>('/api/v1/barberia'),
  /** Edición parcial. 409 (sin codigo) solo si el slug nuevo está en uso o reservado. */
  actualizarBarberia: (datos: ActualizarBarberiaRequest) =>
    api.patch<BarberiaResponse>('/api/v1/barberia', datos),
  /** Todos los servicios de la barbería, activos primero y después por nombre. */
  listarServicios: () => api.get<ServicioResponse[]>('/api/v1/servicios?incluirInactivos=true'),
  /** 201. 409 si ya hay un servicio activo con ese nombre. */
  crearServicio: (datos: CrearServicioRequest) => api.post<ServicioResponse>('/api/v1/servicios', datos),
  /** Edición parcial. 409 si el nombre nuevo choca con otro servicio activo. */
  actualizarServicio: (id: number, datos: ActualizarServicioRequest) =>
    api.patch<ServicioResponse>(`/api/v1/servicios/${id}`, datos),
  /** 204. Baja lógica: deja de aparecer para reservar, los turnos viejos lo siguen mostrando. */
  pausarServicio: (id: number) => api.delete<void>(`/api/v1/servicios/${id}`),
  /** 409 si mientras estaba pausado se creó otro activo con el mismo nombre. */
  reactivarServicio: (id: number) => api.post<ServicioResponse>(`/api/v1/servicios/${id}/reactivar`),
}
