import { describe, expect, it } from 'vitest'
import { horariosPosibles, inicioAhora, pedidoTurno, textoAdvertencias } from './turnoManual'

const ZONA = 'America/Argentina/Buenos_Aires'

describe('horariosPosibles', () => {
  it('ofrece cada 15 minutos los inicios en que el servicio entra entero', () => {
    expect(horariosPosibles([{ inicio: '09:00', fin: '10:00' }], 30)).toEqual(['09:00', '09:15', '09:30'])
  })

  it('arranca en el primer múltiplo de 15 dentro del hueco', () => {
    expect(horariosPosibles([{ inicio: '09:07', fin: '10:00' }], 30)).toEqual(['09:15', '09:30'])
  })

  it('saltea los huecos donde no entra y sigue con los demás', () => {
    expect(
      horariosPosibles(
        [
          { inicio: '10:00', fin: '10:20' },
          { inicio: '11:45', fin: '12:30' },
        ],
        45,
      ),
    ).toEqual(['11:45'])
  })

  it('acepta otro paso', () => {
    expect(horariosPosibles([{ inicio: '09:00', fin: '10:00' }], 30, 30)).toEqual(['09:00', '09:30'])
  })
})

describe('inicioAhora', () => {
  it('redondea hacia abajo a 5 minutos en la zona de la barbería', () => {
    expect(inicioAhora(new Date('2026-12-10T12:07:59Z'), ZONA)).toEqual({
      fecha: '2026-12-10',
      hora: '09:05',
      instante: '2026-12-10T09:05:00-03:00',
    })
  })

  it('una hora justa queda igual', () => {
    expect(inicioAhora(new Date('2026-12-10T12:00:00Z'), ZONA).instante).toBe('2026-12-10T09:00:00-03:00')
  })
})

describe('textoAdvertencias', () => {
  it('sin advertencias, null', () => {
    expect(textoAdvertencias([])).toBeNull()
  })

  it('une las advertencias en una frase', () => {
    expect(textoAdvertencias(['FUERA_DE_HORARIO'])).toBe(
      'Ojo: el turno quedó fuera de tu horario de atención.',
    )
    expect(textoAdvertencias(['FUERA_DE_HORARIO', 'PISA_BLOQUEO'])).toBe(
      'Ojo: el turno quedó fuera de tu horario de atención y se pisa con un bloqueo de tu agenda.',
    )
  })
})

describe('pedidoTurno', () => {
  const base = { servicioId: 1, dia: '2026-12-10', hora: '10:00', notas: '' }
  const inicio = '2026-12-10T10:00:00-03:00'

  it('con una ficha elegida manda clienteId', () => {
    expect(
      pedidoTurno(
        {
          ...base,
          cliente: { id: 21, nombre: 'Juan', telefono: null },
          clienteNuevo: null,
          notas: '  Barba ',
        },
        inicio,
      ),
    ).toEqual({ servicioId: 1, inicio, clienteId: 21, notas: 'Barba' })
  })

  it('con un cliente nuevo lo manda sin el mail vacío', () => {
    expect(
      pedidoTurno(
        { ...base, cliente: null, clienteNuevo: { nombre: 'Ana', telefono: '11 4444-4444', email: '' } },
        inicio,
      ),
    ).toEqual({ servicioId: 1, inicio, clienteNuevo: { nombre: 'Ana', telefono: '11 4444-4444' } })
  })
})
