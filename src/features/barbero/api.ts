import { api } from '../../api/client'
import type {
  ActualizarBarberiaRequest,
  BarberiaCreadaResponse,
  BarberiaResponse,
  CrearBarberiaRequest,
  MensajeResponse,
  RecuperarRequest,
  RegistroRequest,
  RestablecerRequest,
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
}
