import { describe, expect, it } from 'vitest'
import { seccionDe } from './secciones'

describe('seccionDe', () => {
  it.each([
    ['/panel', '/panel'],
    ['/panel/', '/panel'],
    ['/panel/agenda', '/panel/agenda'],
    ['/panel/agenda/nuevo', '/panel/agenda'],
    ['/panel/agenda/sin-turno', '/panel/agenda'],
    ['/panel/clientes/21/historial', '/panel/clientes'],
    ['/panel/gastos/nuevo', '/panel/gastos'],
    ['/panel/horarios/bloqueos', '/panel/horarios'],
    ['/panel/plan/elegir', '/panel/plan'],
    ['/panel/configuracion/datos', '/panel/configuracion'],
    ['/panel/configuracion/categorias-gasto', '/panel/configuracion'],
    ['/panel/compartir', '/panel/configuracion'],
    // Cuelgan de /panel/configuracion, pero son de Proveedores.
    ['/panel/configuracion/proveedores', '/panel/configuracion/proveedores'],
    ['/panel/configuracion/proveedores/3', '/panel/configuracion/proveedores'],
  ])('%s es de %s', (ruta, seccion) => {
    expect(seccionDe(ruta)).toBe(seccion)
  })

  it('una ruta que solo empieza parecido no es de ninguna', () => {
    expect(seccionDe('/panel/agendados')).toBeUndefined()
  })
})
