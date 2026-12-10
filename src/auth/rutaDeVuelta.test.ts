import { describe, expect, it } from 'vitest'
import { usuarioDePrueba } from '../test/renderConRutas'
import { slugDeVolver } from '../features/cliente/auth/slugDeVolver'
import { destinoTrasIngreso, rutaCompletarPerfil, rutaDeVueltaSegura, rutaIngresar } from './rutaDeVuelta'

const sinPerfil = { ...usuarioDePrueba, perfilCompleto: false }

describe('rutaDeVueltaSegura', () => {
  it.each(['/mis-turnos', '/barberia-lucas/reservar?servicio=3'])('acepta rutas internas (%s)', (ruta) => {
    expect(rutaDeVueltaSegura(ruta)).toBe(ruta)
  })

  it.each([null, '', 'mis-turnos', 'https://evil.com', '//evil.com', '/\\evil.com', 'javascript:alert(1)'])(
    'rechaza lo que no es una ruta interna (%s)',
    (ruta) => {
      expect(rutaDeVueltaSegura(ruta)).toBeNull()
    },
  )
})

describe('rutaIngresar y rutaCompletarPerfil', () => {
  it('agregan volver codificado', () => {
    expect(rutaIngresar('/b/reservar?x=1')).toBe('/ingresar?volver=%2Fb%2Freservar%3Fx%3D1')
    expect(rutaCompletarPerfil('/mis-turnos')).toBe('/completar-perfil?volver=%2Fmis-turnos')
  })

  it('omiten un volver externo o vacío', () => {
    expect(rutaIngresar('//evil.com')).toBe('/ingresar')
    expect(rutaCompletarPerfil(null)).toBe('/completar-perfil')
  })
})

describe('destinoTrasIngreso', () => {
  it('con perfil completo va a volver, o al inicio', () => {
    expect(destinoTrasIngreso(usuarioDePrueba, '/mis-turnos')).toBe('/mis-turnos')
    expect(destinoTrasIngreso(usuarioDePrueba, null)).toBe('/')
    expect(destinoTrasIngreso(usuarioDePrueba, 'https://evil.com')).toBe('/')
  })

  it('sin perfil completo pasa antes por /completar-perfil', () => {
    expect(destinoTrasIngreso(sinPerfil, '/mis-turnos')).toBe('/completar-perfil?volver=%2Fmis-turnos')
    expect(destinoTrasIngreso(sinPerfil, '//evil.com')).toBe('/completar-perfil')
  })
})

describe('slugDeVolver', () => {
  it('saca el slug de la barbería', () => {
    expect(slugDeVolver('/barberia-lucas')).toBe('barberia-lucas')
    expect(slugDeVolver('/barberia-lucas/reservar?servicio=3')).toBe('barberia-lucas')
  })

  it('ignora rutas reservadas, externas o sin slug', () => {
    expect(slugDeVolver('/mis-turnos')).toBeNull()
    expect(slugDeVolver('/ingresar')).toBeNull()
    expect(slugDeVolver('//evil.com')).toBeNull()
    expect(slugDeVolver('/')).toBeNull()
    expect(slugDeVolver(null)).toBeNull()
  })
})
