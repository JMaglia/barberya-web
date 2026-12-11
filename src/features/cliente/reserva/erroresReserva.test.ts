import { describe, expect, it } from 'vitest'
import { ApiError, MENSAJE_RESERVAS_SUSPENDIDAS } from '../../../api/errors'
import {
  interpretarErrorReserva,
  MENSAJE_BARBERIA_PROPIA,
  MENSAJE_HORARIO_OCUPADO,
  MENSAJE_RESERVA_EN_CURSO,
  MENSAJE_TOPE_TURNOS,
} from './erroresReserva'

const error = (status: number, extra: Partial<ConstructorParameters<typeof ApiError>[0]> = {}) =>
  new ApiError({ status, title: 'Error', detail: `Detalle ${status}`, ...extra })

describe('interpretarErrorReserva', () => {
  it.each([
    ['HORARIO_NO_DISPONIBLE', 'horario-ocupado', MENSAJE_HORARIO_OCUPADO],
    ['HORARIO_OCUPADO', 'horario-ocupado', MENSAJE_HORARIO_OCUPADO],
    ['TOPE_TURNOS', 'tope', MENSAJE_TOPE_TURNOS],
    ['PERFIL_INCOMPLETO', 'perfil-incompleto', 'Detalle 409'],
    ['FUERA_DE_PLAZO', 'otro', 'Detalle 409'],
  ])('409 %s → %s', (codigo, tipo, mensaje) => {
    expect(interpretarErrorReserva(error(409, { codigo }))).toEqual({ tipo, mensaje })
  })

  it('409 sin código ("Reserva en curso") → en curso, con un mensaje propio', () => {
    expect(interpretarErrorReserva(error(409, { title: 'Reserva en curso' }))).toEqual({
      tipo: 'en-curso',
      mensaje: MENSAJE_RESERVA_EN_CURSO,
    })
  })

  it('RESERVA_EN_BARBERIA_PROPIA → barbería propia', () => {
    expect(
      interpretarErrorReserva(
        error(400, { title: 'Reserva no permitida', codigo: 'RESERVA_EN_BARBERIA_PROPIA' }),
      ),
    ).toEqual({ tipo: 'barberia-propia', mensaje: MENSAJE_BARBERIA_PROPIA })
  })

  it('compatibilidad: 400 "Reserva no permitida" sin código → barbería propia', () => {
    expect(interpretarErrorReserva(error(400, { title: 'Reserva no permitida' }))).toEqual({
      tipo: 'barberia-propia',
      mensaje: MENSAJE_BARBERIA_PROPIA,
    })
    expect(interpretarErrorReserva(error(400)).tipo).toBe('otro')
  })

  it('402 RESERVAS_SUSPENDIDAS', () => {
    expect(interpretarErrorReserva(error(402, { codigo: 'RESERVAS_SUSPENDIDAS' }))).toEqual({
      tipo: 'suspendidas',
      mensaje: MENSAJE_RESERVAS_SUSPENDIDAS,
    })
  })

  it('429 usa el detail', () => {
    expect(interpretarErrorReserva(error(429))).toEqual({
      tipo: 'demasiados-intentos',
      mensaje: 'Detalle 429',
    })
  })

  it('algo que no es ApiError', () => {
    expect(interpretarErrorReserva(new Error('x')).tipo).toBe('otro')
  })
})
