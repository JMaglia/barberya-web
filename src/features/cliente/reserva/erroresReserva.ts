import { esApiError, MENSAJE_RESERVAS_SUSPENDIDAS } from '../../../api/errors'

export const MENSAJE_HORARIO_OCUPADO = 'Ese horario se acaba de ocupar, elegí otro'
export const MENSAJE_TOPE_TURNOS = 'Ya tenés 4 turnos reservados en esta barbería'
export const MENSAJE_BARBERIA_PROPIA =
  'No podés reservar en tu propia barbería. Para cargar turnos, usá la agenda.'
export const MENSAJE_RESERVA_EN_CURSO = 'Estamos procesando otra reserva, probá de nuevo en unos segundos'

export type ErrorReserva =
  | { tipo: 'horario-ocupado'; mensaje: string }
  | { tipo: 'tope'; mensaje: string }
  | { tipo: 'perfil-incompleto'; mensaje: string }
  | { tipo: 'barberia-propia'; mensaje: string }
  | { tipo: 'suspendidas'; mensaje: string }
  | { tipo: 'en-curso'; mensaje: string }
  | { tipo: 'demasiados-intentos'; mensaje: string }
  | { tipo: 'otro'; mensaje: string }

/** Qué hacer con un error del POST de reserva. Se decide por status y `codigo`, nunca leyendo el `detail`. */
export function interpretarErrorReserva(error: unknown): ErrorReserva {
  if (!esApiError(error)) return { tipo: 'otro', mensaje: 'Algo salió mal. Probá de nuevo.' }
  if (error.esReservasSuspendidas) return { tipo: 'suspendidas', mensaje: MENSAJE_RESERVAS_SUSPENDIDAS }
  if (error.esDemasiadosIntentos) return { tipo: 'demasiados-intentos', mensaje: error.detail }

  if (error.status === 409) {
    switch (error.codigo) {
      case 'HORARIO_NO_DISPONIBLE':
      case 'HORARIO_OCUPADO':
        return { tipo: 'horario-ocupado', mensaje: MENSAJE_HORARIO_OCUPADO }
      case 'TOPE_TURNOS':
        return { tipo: 'tope', mensaje: MENSAJE_TOPE_TURNOS }
      case 'PERFIL_INCOMPLETO':
        return { tipo: 'perfil-incompleto', mensaje: error.detail }
      case undefined:
        // El backend no le pone código a "Reserva en curso" (FichaEnCursoException).
        return { tipo: 'en-curso', mensaje: MENSAJE_RESERVA_EN_CURSO }
    }
  }

  if (error.codigo === 'RESERVA_EN_BARBERIA_PROPIA') {
    return { tipo: 'barberia-propia', mensaje: MENSAJE_BARBERIA_PROPIA }
  }
  // TODO: sacar cuando todos los back desplegados manden RESERVA_EN_BARBERIA_PROPIA. Los anteriores respondían
  // 400 sin `codigo`, solo con este title.
  if (error.status === 400 && !error.codigo && error.title === 'Reserva no permitida') {
    return { tipo: 'barberia-propia', mensaje: MENSAJE_BARBERIA_PROPIA }
  }

  return { tipo: 'otro', mensaje: error.detail }
}
