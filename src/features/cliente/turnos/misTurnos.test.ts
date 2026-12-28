import { describe, expect, it } from 'vitest'
import type { MiTurnoResponse } from '../../../api/types'
import { agruparPorBarberia, inicialesDe, rutaRepetir, sePuedeCancelar, slugDesdeLink } from './misTurnos'

const base: MiTurnoResponse = {
  id: 1,
  inicio: '2026-12-01T17:00:00-03:00',
  fin: '2026-12-01T17:30:00-03:00',
  estado: 'COMPLETADO',
  precio: 8000,
  servicio: { nombre: 'Corte', duracionMin: 30 },
  barberia: { nombre: 'Barbería Lucas', slug: 'barberia-lucas', direccion: null, telefono: null },
  cancelableHasta: '2026-11-30T17:00:00-03:00',
  servicioId: 3,
  puedeCancelar: false,
}

const turno = (parcial: Partial<MiTurnoResponse>): MiTurnoResponse => ({ ...base, ...parcial })
const otra = { nombre: 'El Tano', slug: 'el-tano', direccion: null, telefono: null }

describe('agruparPorBarberia', () => {
  it('cuenta solo los completados, con el último servicio de cada barbería y en orden de visita', () => {
    // Del más nuevo al más viejo, como los manda el backend.
    const pasados = [
      turno({ id: 5, barberia: otra, servicioId: 9, servicio: { nombre: 'Barba', duracionMin: 20 } }),
      turno({ id: 4, servicioId: 4, servicio: { nombre: 'Corte y barba', duracionMin: 45 } }),
      turno({ id: 3, estado: 'CANCELADO', barberia: otra }),
      turno({ id: 2 }),
      turno({ id: 1, estado: 'AUSENTE' }),
    ]
    expect(agruparPorBarberia(pasados)).toEqual([
      { slug: 'el-tano', nombre: 'El Tano', visitas: 1, ultimoServicio: { id: 9, nombre: 'Barba' } },
      {
        slug: 'barberia-lucas',
        nombre: 'Barbería Lucas',
        visitas: 2,
        ultimoServicio: { id: 4, nombre: 'Corte y barba' },
      },
    ])
  })

  it('sin completados: vacío', () => {
    expect(agruparPorBarberia([turno({ estado: 'CANCELADO' })])).toEqual([])
  })
})

describe('rutaRepetir', () => {
  it('arma la reserva con el servicio elegido', () => {
    expect(rutaRepetir('barberia-lucas', 3)).toBe('/barberia-lucas/reservar?servicio=3')
  })
})

describe('sePuedeCancelar', () => {
  const enPlazo = Date.parse('2026-11-30T12:00:00-03:00')
  const vencido = Date.parse('2026-11-30T17:00:00-03:00')

  it('con puedeCancelar y en plazo: sí', () => {
    expect(sePuedeCancelar(turno({ puedeCancelar: true }), enPlazo)).toBe(true)
  })

  it('si el plazo venció con la pantalla abierta: no, aunque el back haya dicho que sí', () => {
    expect(sePuedeCancelar(turno({ puedeCancelar: true }), vencido)).toBe(false)
  })

  it('si el back dice que no: no, aunque esté en plazo', () => {
    expect(sePuedeCancelar(turno({ puedeCancelar: false }), enPlazo)).toBe(false)
  })

  it('un turno recién reservado (sin puedeCancelar) usa el estado', () => {
    const { puedeCancelar: _p, servicioId: _s, ...reciente } = turno({ estado: 'CONFIRMADO' })
    void _p
    void _s
    expect(sePuedeCancelar(reciente, enPlazo)).toBe(true)
    expect(sePuedeCancelar({ ...reciente, estado: 'CANCELADO' }, enPlazo)).toBe(false)
  })
})

describe('slugDesdeLink', () => {
  it.each([
    'don-ramon',
    ' Don-Ramon ',
    'barberya.com.ar/don-ramon',
    'https://barberya.com.ar/don-ramon/reservar?servicio=3',
    'https://www.barberya.com.ar/don-ramon#x',
  ])('%s → don-ramon', (texto) => {
    expect(slugDesdeLink(texto)).toBe('don-ramon')
  })

  it.each(['', 'barberya.com.ar', 'https://instagram.com/don-ramon', 'don ramón', 'barberya.com.ar/panel'])(
    '"%s" no sirve',
    (texto) => {
      expect(slugDesdeLink(texto)).toBeNull()
    },
  )
})

describe('inicialesDe', () => {
  it('saltea "Barbería" si hay algo más', () => {
    expect(inicialesDe('Barbería Don Ramón')).toBe('DR')
    expect(inicialesDe('Ibiza Barber')).toBe('IB')
    expect(inicialesDe('Barbería')).toBe('B')
  })
})
