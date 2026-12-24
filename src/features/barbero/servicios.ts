import type { ServicioResponse } from '../../api/types'

/** "N servicios" activos; nada mientras carga o si falló (la fila igual lleva a la pantalla). */
export function resumenServicios(servicios: ServicioResponse[] | undefined) {
  if (!servicios) return undefined
  const activos = servicios.filter((servicio) => servicio.activo).length
  if (activos === 0) return 'Sin servicios'
  return activos === 1 ? '1 servicio' : `${activos} servicios`
}
