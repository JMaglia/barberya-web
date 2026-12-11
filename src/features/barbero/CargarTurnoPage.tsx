import { PantallaTurnoManual } from './PantallaTurnoManual'

/** Cargar un turno a mano (diseño B5c): cliente, servicio, día y horario, y notas. */
export function CargarTurnoPage() {
  return <PantallaTurnoManual modo="cargar" />
}
