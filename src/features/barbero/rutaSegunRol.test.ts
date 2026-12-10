import { describe, expect, it } from 'vitest'
import type { MeResponse } from '../../api/types'
import { conVolver, RUTA_CREAR_BARBERIA, rutaSegunRol } from './rutaSegunRol'

const cliente: MeResponse = {
  id: 1,
  nombre: 'Ana',
  apellido: null,
  email: 'ana@example.com',
  telefono: null,
  emailVerificado: true,
  perfilCompleto: false,
  barberiaId: null,
  rol: null,
}
const dueno: MeResponse = { ...cliente, barberiaId: 7, rol: 'DUENO' }
const empleado: MeResponse = { ...cliente, barberiaId: 7, rol: 'BARBERO' }

describe('rutaSegunRol', () => {
  it('DUENO con barbería → inicio del panel, o a donde iba', () => {
    expect(rutaSegunRol(dueno, null)).toBe('/panel')
    expect(rutaSegunRol(dueno, '/panel/agenda')).toBe('/panel/agenda')
  })

  it('DUENO que venía a crear la barbería → panel (ya la tiene)', () => {
    expect(rutaSegunRol(dueno, RUTA_CREAR_BARBERIA)).toBe('/panel')
  })

  it('sin barbería y desde la entrada del barbero → crear barbería', () => {
    expect(rutaSegunRol(cliente, RUTA_CREAR_BARBERIA)).toBe(RUTA_CREAR_BARBERIA)
  })

  it('cliente sin destino → mis turnos', () => {
    expect(rutaSegunRol(cliente, null)).toBe('/mis-turnos')
  })

  it('empleado → mis turnos (todavía no hay pantalla de empleado)', () => {
    expect(rutaSegunRol(empleado, null)).toBe('/mis-turnos')
  })

  it('ignora un volver externo', () => {
    expect(rutaSegunRol(cliente, 'https://otro.sitio')).toBe('/mis-turnos')
    expect(rutaSegunRol(dueno, '//otro.sitio')).toBe('/panel')
  })
})

describe('conVolver', () => {
  it('conserva el volver seguro y descarta el resto', () => {
    expect(conVolver('/registro', RUTA_CREAR_BARBERIA)).toBe('/registro?volver=%2Fpanel%2Fcrear-barberia')
    expect(conVolver('/registro', null)).toBe('/registro')
    expect(conVolver('/registro', 'https://otro.sitio')).toBe('/registro')
  })
})
