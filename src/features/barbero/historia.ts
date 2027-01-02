import type { ServicioPublicoResponse } from '../../api/types'

// Lógica de "Subir historia con turnos", sin React ni canvas.

/** Los que entran en la imagen. El resto se resume en "+N más en el link". */
export const TURNOS_MAX = 9

/** Hasta esta cantidad, pastillas grandes en 2 columnas. */
const TURNOS_GRANDES_MAX = 4

/** El servicio con el que se buscan los turnos libres: el más corto. */
export function servicioMasCorto(servicios: ServicioPublicoResponse[]) {
  return servicios.reduce<ServicioPublicoResponse | undefined>(
    (corto, servicio) => (corto && corto.duracionMin <= servicio.duracionMin ? corto : servicio),
    undefined,
  )
}

/**
 * De los inicios libres que da el back (uno cada 15 minutos), los que pueden ocuparse todos a la vez: saltea los que se
 * pisan con el anterior, contando la pausa entre turnos, y los que ya pasaron (`ahora`, en ms).
 */
export function turnosSinPisarse(horarios: string[], minutosPorTurno: number, ahora: number): string[] {
  const turnos: string[] = []
  let libreDesde = ahora
  for (const horario of horarios) {
    const inicio = new Date(horario).getTime()
    if (inicio < libreDesde) continue
    turnos.push(horario)
    libreDesde = inicio + minutosPorTurno * 60_000
  }
  return turnos
}

/** Cómo se reparten las horas ("HH:mm") en la imagen. */
export function repartirTurnos(horas: string[]) {
  return {
    visibles: horas.slice(0, TURNOS_MAX),
    resto: Math.max(0, horas.length - TURNOS_MAX),
    columnas: horas.length <= TURNOS_GRANDES_MAX ? 2 : 3,
  }
}

/** `fecha`: "YYYY-MM-DD". */
export const nombreArchivo = (fecha: string) => `historia-turnos-${fecha}.png`
