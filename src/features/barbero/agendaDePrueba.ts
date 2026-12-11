// Datos y backend simulado para los tests de la agenda (AgendaPage y DetalleTurno). Solo se importa desde tests.
import type { AgendaResponse, DiaAgenda, FranjaHoraria, TurnoAgendaResponse } from '../../api/types'
import { barberiaDePrueba, json, simularFetch } from '../../test/renderConRutas'
import { sumarDias } from './fechasEnZona'

/** Jueves 10 de diciembre de 2026, 09:00 en Buenos Aires. */
export const AHORA = new Date('2026-12-10T12:00:00Z')
export const HOY = '2026-12-10'

/** Jueves (4) de 8 a 18. */
export const franjasDePrueba: FranjaHoraria[] = [{ diaSemana: 4, horaInicio: '08:00', horaFin: '18:00' }]

function turno(
  id: number,
  inicio: string,
  fin: string,
  datos: Partial<TurnoAgendaResponse> = {},
): TurnoAgendaResponse {
  return {
    id,
    inicio: `${HOY}T${inicio}:00-03:00`,
    fin: `${HOY}T${fin}:00-03:00`,
    estado: 'CONFIRMADO',
    precio: 8000,
    servicio: { nombre: 'Corte', duracionMin: 30 },
    cliente: { nombre: 'Juan Pérez', telefono: '11 5555-5555' },
    canceladoPor: null,
    ...datos,
  }
}

/** Ya empezó: se completa o se marca que no vino. */
export const turnoJuan = () => turno(1, '08:00', '08:30')
/** Todavía no empezó y no tiene celular: solo se cancela. */
export const turnoAna = () =>
  turno(2, '11:00', '11:45', {
    precio: 5000,
    servicio: { nombre: 'Barba', duracionMin: 45 },
    cliente: { nombre: 'Ana Gómez', telefono: null },
  })
/** Completado: se revierte. */
export const turnoPedro = () =>
  turno(3, '07:00', '07:30', { estado: 'COMPLETADO', cliente: { nombre: 'Pedro Ruiz', telefono: null } })

export const bloqueoTramite = {
  id: 7,
  inicio: `${HOY}T15:00:00-03:00`,
  fin: `${HOY}T16:00:00-03:00`,
  motivo: 'Trámite',
}

type Responder = (id: number, accion: string) => Response

/**
 * Backend de la agenda: barbería, horarios, la agenda del rango pedido (con `turnos` el jueves 10) y los POST de
 * cambio de estado. `turnos` es mutable: un test puede cambiar el estado para la relectura.
 */
export function simularAgenda({
  turnos = [turnoJuan(), turnoAna(), turnoPedro()],
  bloqueos = [bloqueoTramite],
  accion = () => json(200, {}),
  agenda,
}: {
  turnos?: TurnoAgendaResponse[]
  bloqueos?: DiaAgenda['bloqueos']
  accion?: Responder
  agenda?: () => Response | undefined
} = {}) {
  return simularFetch((url, metodo) => {
    if (url.endsWith('/api/v1/barberia')) return json(200, barberiaDePrueba)
    if (url.endsWith('/api/v1/horarios')) return json(200, franjasDePrueba)
    const post = /\/api\/v1\/turnos\/(\d+)\/(\w+)$/.exec(url)
    if (post && metodo === 'POST') return accion(Number(post[1]), post[2])
    const consulta = /\/api\/v1\/agenda\?desde=([\d-]+)&hasta=([\d-]+)/.exec(url)
    if (consulta) {
      const propia = agenda?.()
      if (propia) return propia
      const dias: DiaAgenda[] = []
      for (let fecha = consulta[1]; fecha <= consulta[2]; fecha = sumarDias(fecha, 1)) {
        dias.push(
          fecha === HOY ? { fecha, turnos: [...turnos], bloqueos } : { fecha, turnos: [], bloqueos: [] },
        )
      }
      const respuesta: AgendaResponse = { zonaHoraria: barberiaDePrueba.zonaHoraria, dias }
      return json(200, respuesta)
    }
    return json(404)
  })
}

/** URLs de los GET a la agenda. */
export function pedidosAgenda(fetchMock: ReturnType<typeof simularFetch>) {
  return fetchMock.mock.calls.map(([input]) => String(input)).filter((url) => url.includes('/api/v1/agenda'))
}
