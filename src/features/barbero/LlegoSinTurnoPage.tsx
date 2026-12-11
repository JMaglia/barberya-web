import { PantallaTurnoManual } from './PantallaTurnoManual'

/** Alguien que llegó sin turno (diseño B6b): como cargar turno, pero empieza ahora (redondeado a 5 minutos). */
export function LlegoSinTurnoPage() {
  return <PantallaTurnoManual modo="sinTurno" />
}
