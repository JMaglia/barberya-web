import { describe, expect, it } from 'vitest'
import type { DiaAgenda } from '../../api/types'
import {
  claveMes,
  coberturaFijos,
  diaDelCorte,
  ingresosPorDia,
  mejorDia,
  mesDesdeUrl,
  mesesSeleccionables,
  rangoDelMes,
  semanaDeLunes,
  serviciosMasPedidos,
  sinDatos,
  sumarMeses,
  variablesPorCategoria,
  variacion,
} from './estadisticas'
import {
  gastosDeDiciembre,
  mesDiciembre,
  mesVacio,
  turnosDeDiciembre,
} from './estadisticasDePrueba'

const diasDeDiciembre = (): DiaAgenda[] =>
  Object.entries(turnosDeDiciembre()).map(([fecha, turnos]) => ({ fecha, turnos, bloqueos: [] }))

describe('variacion', () => {
  it('sube o baja con signo y redondeado', () => {
    expect(variacion(50000, 40000)).toEqual({ porcentaje: 25, texto: '+25%', tono: 'mejora' })
    expect(variacion(30, 40)).toEqual({ porcentaje: -25, texto: '−25%', tono: 'empeora' })
    expect(variacion(1, 3)?.porcentaje).toBe(-67)
    expect(variacion(5, 5)).toEqual({ porcentaje: 0, texto: '0%', tono: 'igual' })
  })

  it('con menosEsMejor (gastos, cancelados) subir empeora y bajar mejora', () => {
    expect(variacion(26000, 20000, true)?.tono).toBe('empeora')
    expect(variacion(3, 4, true)?.tono).toBe('mejora')
  })

  it('compara contra el valor absoluto si el anterior era negativo', () => {
    expect(variacion(1000, -1000)).toEqual({ porcentaje: 200, texto: '+200%', tono: 'mejora' })
  })

  it('sin mes anterior (0) no hay variación', () => {
    expect(variacion(5, 0)).toBeNull()
  })
})

describe('meses', () => {
  it('suma y resta meses cruzando el año', () => {
    expect(sumarMeses({ anio: 2026, mes: 1 }, -1)).toEqual({ anio: 2025, mes: 12 })
    expect(sumarMeses({ anio: 2026, mes: 12 }, 1)).toEqual({ anio: 2027, mes: 1 })
    expect(claveMes({ anio: 2026, mes: 3 })).toBe('2026-03')
  })

  it('se pueden elegir el actual y los 11 anteriores', () => {
    const meses = mesesSeleccionables({ anio: 2026, mes: 3 })
    expect(meses).toHaveLength(12)
    expect(meses[0]).toEqual({ anio: 2026, mes: 3 })
    expect(meses[11]).toEqual({ anio: 2025, mes: 4 })
    expect(mesDesdeUrl('2025-04', meses)).toEqual({ anio: 2025, mes: 4 })
    expect(mesDesdeUrl('2025-03', meses)).toBeNull()
    expect(mesDesdeUrl('cualquiera', meses)).toBeNull()
    expect(mesDesdeUrl(null, meses)).toBeNull()
  })

  it('rango del mes con el último día correcto (también febrero bisiesto)', () => {
    expect(rangoDelMes({ anio: 2026, mes: 11 })).toEqual({ desde: '2026-11-01', hasta: '2026-11-30' })
    expect(rangoDelMes({ anio: 2028, mes: 2 })).toEqual({ desde: '2028-02-01', hasta: '2028-02-29' })
    expect(rangoDelMes({ anio: 2026, mes: 12 }).hasta).toBe('2026-12-31')
  })
})

describe('datos que salen de la agenda del mes', () => {
  it('ingresos por día: solo los completados', () => {
    expect(ingresosPorDia(diasDeDiciembre())).toEqual([
      { fecha: '2026-12-03', dia: 3, monto: 16000 },
      { fecha: '2026-12-07', dia: 7, monto: 10000 },
      { fecha: '2026-12-10', dia: 10, monto: 24000 },
    ])
  })

  it('mejor día: el de más ingresos, el primero si empatan; null sin ingresos', () => {
    expect(mejorDia(ingresosPorDia(diasDeDiciembre()))?.dia).toBe(10)
    expect(
      mejorDia([
        { fecha: '2026-12-01', dia: 1, monto: 5 },
        { fecha: '2026-12-02', dia: 2, monto: 5 },
      ])?.dia,
    ).toBe(1)
    expect(mejorDia([{ fecha: '2026-12-01', dia: 1, monto: 0 }])).toBeNull()
  })

  it('servicios más pedidos: completados por servicio, de mayor a menor', () => {
    expect(serviciosMasPedidos(diasDeDiciembre())).toEqual([
      { nombre: 'Corte', cantidad: 4 },
      { nombre: 'Barba', cantidad: 1 },
    ])
  })

  it('día del corte N', () => {
    expect(diaDelCorte(diasDeDiciembre(), 2)).toBe(3)
    expect(diaDelCorte(diasDeDiciembre(), 3)).toBe(7)
    expect(diaDelCorte(diasDeDiciembre(), 5)).toBe(10)
    expect(diaDelCorte(diasDeDiciembre(), 6)).toBeNull()
    expect(diaDelCorte(diasDeDiciembre(), 0)).toBeNull()
  })

  it('cobertura de fijos: solo cuando los cortes ya alcanzan', () => {
    expect(coberturaFijos(mesDiciembre(), diasDeDiciembre())).toEqual({ cortes: 3, dia: 7 })
    const faltan = { ...mesDiciembre(), coberturaFijos: { cortesParaCubrir: 6, cortesRealizados: 5 } }
    expect(coberturaFijos(faltan, diasDeDiciembre())).toBeNull()
    const sinTicket = { ...mesDiciembre(), coberturaFijos: { cortesParaCubrir: null, cortesRealizados: 0 } }
    expect(coberturaFijos(sinTicket, diasDeDiciembre())).toBeNull()
    const sinFijos = { ...mesDiciembre(), gastos: { ...mesDiciembre().gastos, fijos: { total: 0, pagado: 0, pendiente: 0 } } }
    expect(coberturaFijos(sinFijos, diasDeDiciembre())).toBeNull()
  })
})

describe('otros', () => {
  it('variables por categoría, sin los fijos pagados', () => {
    expect(variablesPorCategoria(gastosDeDiciembre())).toEqual([
      { nombre: 'Insumos', total: 5000 },
      { nombre: 'Limpieza', total: 1000 },
    ])
  })

  it('un gasto sin categoría va a "Sin categoría"', () => {
    const [gasto] = gastosDeDiciembre()
    expect(variablesPorCategoria([{ ...gasto, categoria: null }])).toEqual([
      { nombre: 'Sin categoría', total: 4000 },
    ])
  })

  it('sin datos: nada de nada en el mes', () => {
    expect(sinDatos(mesVacio(2026, 12))).toBe(true)
    expect(sinDatos({ ...mesVacio(2026, 12), cancelados: 1 })).toBe(false)
    expect(sinDatos(mesDiciembre())).toBe(false)
  })

  it('ordena la semana de lunes a domingo', () => {
    expect(semanaDeLunes(mesVacio(2026, 12).diasConMasTurnos).map((d) => d.diaSemana)).toEqual([
      1, 2, 3, 4, 5, 6, 0,
    ])
  })
})
