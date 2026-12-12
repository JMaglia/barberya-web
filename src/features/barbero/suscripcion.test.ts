import { describe, expect, it } from 'vitest'
import { suscripcionDePrueba } from './estadisticasDePrueba'
import { estaVencida, mostrarAvisoPrueba, textoDiasPrueba, textoFechaFin } from './suscripcion'

describe('suscripcion', () => {
  it('vencida o cancelada cortan el panel; prueba y activa no', () => {
    expect(estaVencida({ estado: 'VENCIDA' })).toBe(true)
    expect(estaVencida({ estado: 'CANCELADA' })).toBe(true)
    expect(estaVencida({ estado: 'PRUEBA' })).toBe(false)
    expect(estaVencida({ estado: 'ACTIVA' })).toBe(false)
  })

  it('texto de los días de prueba, con el último día en 0', () => {
    expect(textoDiasPrueba(12)).toBe('Te quedan 12 días de prueba')
    expect(textoDiasPrueba(1)).toBe('Te queda 1 día de prueba')
    expect(textoDiasPrueba(0)).toBe('Hoy es el último día de tu prueba')
  })

  it('fecha de fin según el estado, tal como viene (ya está en la zona de la barbería)', () => {
    expect(textoFechaFin(suscripcionDePrueba({ fechaFin: '2026-12-16' }))).toBe(
      'Tu prueba termina el miércoles 16 de diciembre',
    )
    expect(textoFechaFin(suscripcionDePrueba({ estado: 'ACTIVA', fechaFin: '2027-01-10' }))).toBe(
      'Tu plan vence el domingo 10 de enero',
    )
    expect(textoFechaFin(suscripcionDePrueba({ estado: 'VENCIDA', fechaFin: '2026-12-01' }))).toBe(
      'Venció el martes 1 de diciembre',
    )
    expect(textoFechaFin(suscripcionDePrueba({ estado: 'ACTIVA', fechaFin: null }))).toBeNull()
  })

  it('el aviso aparece solo en prueba y con 7 días o menos', () => {
    expect(mostrarAvisoPrueba({ estado: 'PRUEBA', diasRestantes: 7 })).toBe(true)
    expect(mostrarAvisoPrueba({ estado: 'PRUEBA', diasRestantes: 0 })).toBe(true)
    expect(mostrarAvisoPrueba({ estado: 'PRUEBA', diasRestantes: 8 })).toBe(false)
    expect(mostrarAvisoPrueba({ estado: 'ACTIVA', diasRestantes: 3 })).toBe(false)
  })
})
