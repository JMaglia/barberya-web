import type { TurnoAgendaResponse } from '../../api/types'
import type { ChipVariant } from '../../components/ui'
import { partesEnZona } from '../../lib/fechasEnZona'
import { estadoEnAgenda, textoQuienCancelo } from './agenda'

/** Color de la barra vertical de cada turno, según su estado. */
const BARRAS: Record<ChipVariant, string> = {
  disponible: 'bg-disponible',
  oro: 'bg-oro',
  neutro: 'bg-apagado',
  aviso: 'bg-aviso',
}

/** Lo que muestra un turno en la agenda, igual en la lista del día y en la semana. */
export function turnoEnAgenda(turno: TurnoAgendaResponse, zona: string, ahora: Date) {
  const hora = partesEnZona(turno.inicio, zona).hora
  const estado = estadoEnAgenda(turno, ahora)
  const quienCancelo = textoQuienCancelo(turno)
  const duracion = `${turno.servicio.duracionMin} min`
  return {
    hora,
    estado,
    quienCancelo,
    duracion,
    barra: BARRAS[estado.variante],
    /** Los cancelados se ven atenuados. */
    atenuado: turno.estado === 'CANCELADO' && 'opacity-80',
    /** Nombre para lectores de pantalla. */
    nombre: [hora, turno.cliente.nombre, turno.servicio.nombre, duracion, quienCancelo, estado.texto]
      .filter(Boolean)
      .join(', '),
  }
}
