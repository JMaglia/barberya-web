import type { TurnoAgendaResponse } from '../../api/types'
import { estaEnCurso } from './agenda'

// Lógica de la pantalla de Inicio del barbero, sin React.

export type TurnoQueQueda = {
  turno: TurnoAgendaResponse
  /** Ya empezó y todavía no terminó. */
  enCurso: boolean
}

/** Los turnos confirmados que todavía no terminaron, por hora de inicio. */
export function proximosTurnos(turnos: TurnoAgendaResponse[], ahora: Date): TurnoQueQueda[] {
  const ms = ahora.getTime()
  return turnos
    .filter((turno) => turno.estado === 'CONFIRMADO' && Date.parse(turno.fin) > ms)
    .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))
    .map((turno) => ({ turno, enCurso: estaEnCurso(turno, ahora) }))
}
