// Pasos del flujo de reserva. v1 tiene un solo barbero: para sumar el paso de elegir barbero, agregar 'barbero'
// donde corresponda (y su pantalla en ReservarPage); los números y el total de Steps salen de acá.
export const PASOS = ['servicio', 'cuando'] as const

export type Paso = (typeof PASOS)[number]

export const TOTAL_PASOS = PASOS.length

/** Número del paso, desde 1 (para Steps). */
export function numeroDePaso(paso: Paso): number {
  return PASOS.indexOf(paso) + 1
}
