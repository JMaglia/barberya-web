// Datos y backend simulado para los tests de la agenda (AgendaPage y DetalleTurno). Solo se importa desde tests.
import type {
  AdvertenciaTurno,
  AgendaResponse,
  CargarTurnoRequest,
  ClienteBusquedaResponse,
  DiaAgenda,
  FranjaHoraria,
  ServicioResponse,
  TurnoAgendaResponse,
  TurnoCargadoResponse,
} from '../../api/types'
import { barberiaDePrueba, json, simularFetch } from '../../test/renderConRutas'
import { sumarDias } from '../../lib/fechasEnZona'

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
    puedeMarcarAusente: true,
    ausenteHasta: `${sumarDias(HOY, 7)}T${fin}:00-03:00`,
    ...datos,
  }
}

/** Ya terminó (a las 09:00 son las 08:30 pasadas): solo se marca que no vino. */
export const turnoJuan = () => turno(1, '08:00', '08:30')
/** Todavía no empezó y no tiene celular: solo se cancela. */
export const turnoAna = () =>
  turno(2, '11:00', '11:45', {
    precio: 5000,
    servicio: { nombre: 'Barba', duracionMin: 45 },
    cliente: { nombre: 'Ana Gómez', telefono: null },
  })
/** Completado y ya terminado: se marca que no vino. */
export const turnoPedro = () =>
  turno(3, '07:00', '07:30', { estado: 'COMPLETADO', cliente: { nombre: 'Pedro Ruiz', telefono: null } })

export const bloqueoTramite = {
  id: 7,
  inicio: `${HOY}T15:00:00-03:00`,
  fin: `${HOY}T16:00:00-03:00`,
  motivo: 'Trámite',
}

type Responder = (id: number, accion: string) => Response

/** Corte (30 min) y Barba (45 min) activos; Color pausado. */
export const serviciosDePrueba: ServicioResponse[] = [
  { id: 1, nombre: 'Corte', descripcion: null, duracionMin: 30, precio: 8000, activo: true },
  { id: 2, nombre: 'Barba', descripcion: null, duracionMin: 45, precio: 5000, activo: true },
  { id: 3, nombre: 'Color', descripcion: null, duracionMin: 90, precio: 20000, activo: false },
]

export const clientesDePrueba: ClienteBusquedaResponse[] = [
  { id: 21, nombre: 'Juan Pérez', telefono: '11 5555-5555' },
  { id: 22, nombre: 'Juana Ruiz', telefono: null },
]

/** Lo que responde el backend al cargar: el turno del body con el servicio Corte y sin advertencias. */
export function turnoCargado(body: CargarTurnoRequest, advertencias: AdvertenciaTurno[] = []) {
  const inicio = new Date(body.inicio)
  const respuesta: TurnoCargadoResponse = {
    turno: {
      id: 99,
      inicio: body.inicio,
      fin: new Date(inicio.getTime() + 30 * 60000).toISOString(),
      estado: 'CONFIRMADO',
      precio: 8000,
      servicio: { nombre: 'Corte', duracionMin: 30 },
      cliente: { nombre: 'Juan Pérez', telefono: null },
      canceladoPor: null,
      puedeMarcarAusente: false,
      ausenteHasta: new Date(inicio.getTime() + (30 + 7 * 24 * 60) * 60000).toISOString(),
    },
    advertencias,
  }
  return json(201, respuesta)
}

/**
 * Backend de la agenda: barbería, horarios, servicios, la agenda del rango pedido (con `turnos` el jueves 10), los
 * POST de cambio de estado, la búsqueda de clientes y la carga de turnos. `turnos` es mutable: un test puede
 * cambiar el estado para la relectura.
 */
export function simularAgenda({
  turnos = [turnoJuan(), turnoAna(), turnoPedro()],
  bloqueos = [bloqueoTramite],
  accion = () => json(200, {}),
  agenda,
  buscar = (q) =>
    json(
      200,
      clientesDePrueba.filter((c) => c.nombre.toLowerCase().includes(q.toLowerCase())),
    ),
  cargar = (body) => turnoCargado(body),
  ficha = () => json(404),
  horarios = () => json(200, franjasDePrueba),
}: {
  turnos?: TurnoAgendaResponse[]
  bloqueos?: DiaAgenda['bloqueos']
  accion?: Responder
  agenda?: () => Response | undefined
  buscar?: (q: string) => Response
  cargar?: (body: CargarTurnoRequest) => Response
  /** GET /api/v1/clientes/{id} (la ficha de "Reservar turno" desde Clientes). */
  ficha?: (id: number) => Response
  horarios?: () => Response
} = {}) {
  return simularFetch((url, metodo, body) => {
    if (url.endsWith('/api/v1/barberia')) return json(200, barberiaDePrueba)
    if (url.endsWith('/api/v1/horarios')) return horarios()
    if (url.includes('/api/v1/servicios')) return json(200, serviciosDePrueba)
    const busqueda = /\/api\/v1\/clientes\/buscar\?q=(.*)$/.exec(url)
    if (busqueda) return buscar(decodeURIComponent(busqueda[1]))
    const unaFicha = /\/api\/v1\/clientes\/(\d+)$/.exec(url)
    if (unaFicha) return ficha(Number(unaFicha[1]))
    if (url.endsWith('/api/v1/turnos') && metodo === 'POST') return cargar(body as CargarTurnoRequest)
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

/** Términos buscados en GET /api/v1/clientes/buscar. */
export function pedidosBuscar(fetchMock: ReturnType<typeof simularFetch>) {
  return fetchMock.mock.calls
    .map(([input]) => /\/api\/v1\/clientes\/buscar\?q=(.*)$/.exec(String(input))?.[1])
    .filter((q): q is string => q !== undefined)
    .map(decodeURIComponent)
}

/** Bodies de los POST /api/v1/turnos. */
export function pedidosCargar(fetchMock: ReturnType<typeof simularFetch>) {
  return fetchMock.mock.calls
    .filter(([input, init]) => String(input).endsWith('/api/v1/turnos') && init?.method === 'POST')
    .map(([, init]) => JSON.parse(String(init?.body)) as CargarTurnoRequest)
}

/** URLs de los GET a la agenda. */
export function pedidosAgenda(fetchMock: ReturnType<typeof simularFetch>) {
  return fetchMock.mock.calls.map(([input]) => String(input)).filter((url) => url.includes('/api/v1/agenda'))
}
