import type { AdvertenciaTurno, CargarTurnoRequest, ServicioResponse } from '../../api/types'
import { instanteEnZona, partesEnZona } from '../../lib/fechasEnZona'
import { aHora, aMinutos, type Hueco } from './agenda'
import type { TurnoManualValidado } from './esquemas'

// Lógica de "Cargar turno" y "Llegó sin turno", sin React.

/** Cada cuántos minutos se ofrecen horarios en los chips. */
export const PASO_HORARIOS_MIN = 15

/**
 * Horarios "HH:mm" (múltiplos de `paso`) en los que el servicio entra entero dentro de algún hueco libre.
 * Los huecos ya vienen sin los turnos (con la pausa), los bloqueos y lo que ya pasó (ver huecosDelDia).
 */
export function horariosPosibles(huecos: Hueco[], duracionMin: number, paso = PASO_HORARIOS_MIN): string[] {
  const horarios: string[] = []
  for (const hueco of huecos) {
    const fin = aMinutos(hueco.fin)
    for (
      let inicio = Math.ceil(aMinutos(hueco.inicio) / paso) * paso;
      inicio + duracionMin <= fin;
      inicio += paso
    ) {
      horarios.push(aHora(inicio))
    }
  }
  return horarios
}

/**
 * "Llegó sin turno": ahora en la zona de la barbería, redondeado hacia abajo a 5 minutos (así el turno ya empezó y
 * se puede completar enseguida). `instante` con el offset de la zona.
 */
export function inicioAhora(ahora: Date, zona: string) {
  const { fecha, hora } = partesEnZona(ahora, zona)
  const minutos = aMinutos(hora)
  const redondeada = aHora(minutos - (minutos % 5))
  return { fecha, hora: redondeada, instante: instanteEnZona(fecha, redondeada, zona) }
}

const TEXTO_ADVERTENCIA: Record<AdvertenciaTurno, string> = {
  FUERA_DE_HORARIO: 'quedó fuera de tu horario de atención',
  PISA_BLOQUEO: 'se pisa con un bloqueo de tu agenda',
}

/** "Ojo: el turno quedó fuera de tu horario de atención y se pisa con un bloqueo de tu agenda." */
export function textoAdvertencias(advertencias: AdvertenciaTurno[]) {
  if (advertencias.length === 0) return null
  return `Ojo: el turno ${advertencias.map((a) => TEXTO_ADVERTENCIA[a]).join(' y ')}.`
}

/** Lo que se manda al backend: o el cliente elegido o el nuevo (sin los opcionales vacíos). */
export function pedidoTurno(datos: TurnoManualValidado, inicio: string): CargarTurnoRequest {
  const notas = datos.notas.trim()
  const pedido: CargarTurnoRequest = { servicioId: datos.servicioId ?? 0, inicio }
  if (datos.cliente) pedido.clienteId = datos.cliente.id
  else if (datos.clienteNuevo) {
    const { nombre, telefono, email } = datos.clienteNuevo
    pedido.clienteNuevo = { nombre, telefono, ...(email && { email }) }
  }
  if (notas) pedido.notas = notas
  return pedido
}

/** Los servicios que se pueden cargar: solo los activos (el backend rechaza los pausados). */
export const serviciosActivos = (servicios: ServicioResponse[] | undefined) =>
  (servicios ?? []).filter((servicio) => servicio.activo)
