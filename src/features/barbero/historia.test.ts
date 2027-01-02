import { describe, expect, it } from 'vitest'
import { nombreArchivo, repartirTurnos, servicioMasCorto, turnosSinPisarse } from './historia'

const instante = (hora: string) => `2027-01-02T${hora}:00-03:00`
const ms = (hora: string) => new Date(instante(hora)).getTime()
const horas = (turnos: string[]) => turnos.map((t) => t.slice(11, 16))

describe('servicioMasCorto', () => {
  const servicio = (id: number, duracionMin: number) => ({
    id,
    duracionMin,
    nombre: `S${id}`,
    descripcion: null,
    precio: 1,
  })

  it('el de menor duración; si empatan, el primero', () => {
    expect(servicioMasCorto([servicio(1, 45), servicio(2, 30), servicio(3, 30)])?.id).toBe(2)
    expect(servicioMasCorto([])).toBeUndefined()
  })
})

describe('turnosSinPisarse', () => {
  const cada15 = ['10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '14:10', '14:15'].map(instante)

  it('saltea los que se pisan con el anterior', () => {
    expect(horas(turnosSinPisarse(cada15, 30, ms('08:00')))).toEqual(['10:00', '10:30', '11:00', '14:10'])
  })

  it('cuenta la pausa entre turnos', () => {
    expect(horas(turnosSinPisarse(cada15, 30 + 10, ms('08:00')))).toEqual(['10:00', '10:45', '14:10'])
  })

  it('no incluye los que ya pasaron', () => {
    expect(horas(turnosSinPisarse(cada15, 30, ms('10:20')))).toEqual(['10:30', '11:00', '14:10'])
    expect(turnosSinPisarse(cada15, 30, ms('20:00'))).toEqual([])
  })
})

describe('repartirTurnos', () => {
  const lista = (n: number) => Array.from({ length: n }, (_, i) => `${i + 10}:00`)

  it.each([
    [0, 0, 0, 2],
    [3, 3, 0, 2],
    [4, 4, 0, 2],
    [5, 5, 0, 3],
    [9, 9, 0, 3],
    [12, 9, 3, 3],
  ])('%i turnos: %i en la imagen, %i más en el link, %i columnas', (total, visibles, resto, columnas) => {
    const reparto = repartirTurnos(lista(total))
    expect(reparto.visibles).toEqual(lista(total).slice(0, visibles))
    expect(reparto).toMatchObject({ resto, columnas })
  })
})

it('nombreArchivo lleva la fecha', () => {
  expect(nombreArchivo('2027-01-02')).toBe('historia-turnos-2027-01-02.png')
})
