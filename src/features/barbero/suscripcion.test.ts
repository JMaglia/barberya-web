import { describe, expect, it } from 'vitest'
import type { FuncionPlan } from '../../api/types'
import { planesDePrueba, suscripcionDePrueba } from './estadisticasDePrueba'
import {
  estaVencida,
  mostrarAvisoPrueba,
  nombrePlan,
  ordenarPlanes,
  resumenPlan,
  textoDiasPrueba,
  textoFechaFin,
  textosFunciones,
} from './suscripcion'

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

  it('resumen del plan para el menú, en cada estado', () => {
    const resumen = (datos: Parameters<typeof suscripcionDePrueba>[0]) =>
      Object.values(resumenPlan(suscripcionDePrueba(datos)))
    expect(resumen({ diasRestantes: 13 })).toEqual(['Prueba gratis · plan Pro', 'Quedan 13 días'])
    expect(resumen({ diasRestantes: 1 })).toEqual(['Prueba gratis · plan Pro', 'Queda 1 día'])
    expect(resumen({ diasRestantes: 0 })).toEqual(['Prueba gratis · plan Pro', 'Último día'])
    expect(resumen({ estado: 'ACTIVA', fechaFin: '2027-01-10' })).toEqual([
      'Plan Pro',
      'Activo · vence el dom 10 ene',
    ])
    expect(resumen({ estado: 'ACTIVA', fechaFin: null, codigoPlan: 'BASICO' })).toEqual([
      'Plan Básico',
      'Activo',
    ])
    expect(resumen({ estado: 'VENCIDA' })).toEqual(['Plan Pro', 'Vencido'])
    expect(resumen({ estado: 'CANCELADA' })).toEqual(['Plan Pro', 'Vencido'])
  })

  it('el aviso aparece solo en prueba y con 3 días o menos', () => {
    expect(mostrarAvisoPrueba({ estado: 'PRUEBA', diasRestantes: 3 })).toBe(true)
    expect(mostrarAvisoPrueba({ estado: 'PRUEBA', diasRestantes: 0 })).toBe(true)
    expect(mostrarAvisoPrueba({ estado: 'PRUEBA', diasRestantes: 4 })).toBe(false)
    expect(mostrarAvisoPrueba({ estado: 'ACTIVA', diasRestantes: 3 })).toBe(false)
  })

  it('nombre del plan: sale del código y, si no viene, del nombre del backend', () => {
    expect(nombrePlan({ plan: 'x', codigoPlan: 'BASICO' })).toBe('Básico')
    expect(nombrePlan({ plan: 'x', codigoPlan: 'PRO' })).toBe('Pro')
    expect(nombrePlan({ plan: 'Otro' })).toBe('Otro')
  })

  it('funciones en español, salteando las que no conoce', () => {
    expect(textosFunciones(['GASTOS', 'NUEVA' as FuncionPlan, 'ESTADISTICAS_MES'])).toEqual([
      'Gastos fijos y variables',
      'Estadísticas del mes',
    ])
  })

  it('ordena los planes con Pro primero', () => {
    expect(ordenarPlanes(planesDePrueba()).map((plan) => plan.codigo)).toEqual(['PRO', 'BASICO'])
  })
})
