// Datos y backend simulado para los tests de Clientes (lista, ficha e historial). Solo se importa desde tests.
import type {
  ClienteBusquedaResponse,
  ClienteListadoResponse,
  FichaClienteResponse,
  PaginaResponse,
  TurnoHistorialResponse,
} from '../../api/types'
import { barberiaDePrueba, json, simularFetch } from '../../test/renderConRutas'

export { AHORA } from './agendaDePrueba'

export function pagina<T>(
  contenido: T[],
  numero = 0,
  totalPaginas = 1,
  totalElementos?: number,
): PaginaResponse<T> {
  return {
    contenido,
    pagina: numero,
    tamanio: 20,
    totalElementos: totalElementos ?? contenido.length,
    totalPaginas,
  }
}

/** Juan: 10 visitas, la última el viernes 27/11 (13 días antes de AHORA). Ana: sin visitas ni celular. */
export const listadoDePrueba: ClienteListadoResponse[] = [
  {
    id: 5,
    nombre: 'Juan Pérez',
    telefono: '11 5555-5555',
    tieneCuenta: true,
    turnosCompletados: 10,
    ultimaVisita: '2026-11-27T10:00:00-03:00',
  },
  {
    id: 6,
    nombre: 'Ana Gómez',
    telefono: null,
    tieneCuenta: false,
    turnosCompletados: 0,
    ultimaVisita: null,
  },
]

export const fichaJuan = (datos: Partial<FichaClienteResponse> = {}): FichaClienteResponse => ({
  id: 5,
  nombre: 'Juan Pérez',
  telefono: '11 5555-5555',
  email: 'juan@example.com',
  notas: 'Degradado bajo',
  activo: true,
  tieneCuenta: true,
  creadoEn: '2025-10-03T10:00:00-03:00',
  resumen: {
    turnosCompletados: 10,
    ausencias: 1,
    cancelados: 0,
    totalGastado: 95000,
    ultimaVisita: '2026-11-27T10:00:00-03:00',
  },
  ...datos,
})

function turno(
  id: number,
  inicio: string,
  estado: TurnoHistorialResponse['estado'],
  servicio = 'Corte',
): TurnoHistorialResponse {
  return {
    id,
    inicio,
    fin: inicio,
    estado,
    precio: servicio === 'Corte' ? 8000 : 5000,
    servicio: { nombre: servicio, duracionMin: servicio === 'Corte' ? 30 : 45 },
    canceladoPor: null,
  }
}

/** Del más nuevo al más viejo, como el backend: dos confirmados futuros, un ausente y completados en 2026 y 2025. */
export const historialDePrueba: TurnoHistorialResponse[] = [
  turno(107, '2026-12-20T11:00:00-03:00', 'CONFIRMADO', 'Barba'),
  turno(106, '2026-12-15T10:00:00-03:00', 'CONFIRMADO'),
  turno(105, '2026-11-27T10:00:00-03:00', 'COMPLETADO'),
  turno(104, '2026-11-10T10:00:00-03:00', 'AUSENTE'),
  turno(103, '2026-10-01T10:00:00-03:00', 'COMPLETADO', 'Barba'),
  turno(102, '2025-12-01T10:00:00-03:00', 'COMPLETADO'),
  turno(101, '2025-11-01T10:00:00-03:00', 'COMPLETADO'),
]

type Simulacion = {
  lista?: (activos: boolean, pagina: number) => Response
  buscar?: (q: string) => Response
  ficha?: (id: number) => Response
  historial?: (id: number, pagina: number) => Response
  crear?: (body: unknown) => Response
  actualizar?: (id: number, body: unknown) => Response
  baja?: (id: number) => Response
  reactivar?: (id: number) => Response
}

/** Backend de clientes: la barbería y los endpoints de /api/v1/clientes. */
export function simularClientes({
  lista = () => json(200, pagina(listadoDePrueba)),
  buscar = (q) =>
    json(
      200,
      listadoDePrueba
        .filter((c) => c.nombre.toLowerCase().includes(q.toLowerCase()))
        .map(({ id, nombre, telefono }): ClienteBusquedaResponse => ({ id, nombre, telefono })),
    ),
  ficha = () => json(200, fichaJuan()),
  historial = () => json(200, pagina(historialDePrueba)),
  crear = (body) => json(201, { ...fichaJuan(), ...(body as object), id: 7 }),
  actualizar = (_id, body) => json(200, { ...fichaJuan(), ...(body as object) }),
  baja = () => new Response(null, { status: 204 }),
  reactivar = () => json(200, fichaJuan()),
}: Simulacion = {}) {
  return simularFetch((url, metodo, body) => {
    if (url.endsWith('/api/v1/barberia')) return json(200, barberiaDePrueba)
    const busqueda = /\/api\/v1\/clientes\/buscar\?q=(.*)$/.exec(url)
    if (busqueda) return buscar(decodeURIComponent(busqueda[1]))
    const listado = /\/api\/v1\/clientes\?activos=(\w+)&page=(\d+)/.exec(url)
    if (listado) return lista(listado[1] === 'true', Number(listado[2]))
    if (url.endsWith('/api/v1/clientes') && metodo === 'POST') return crear(body)
    const turnos = /\/api\/v1\/clientes\/(\d+)\/turnos\?page=(\d+)/.exec(url)
    if (turnos) return historial(Number(turnos[1]), Number(turnos[2]))
    const reactivacion = /\/api\/v1\/clientes\/(\d+)\/reactivar$/.exec(url)
    if (reactivacion && metodo === 'POST') return reactivar(Number(reactivacion[1]))
    const unaFicha = /\/api\/v1\/clientes\/(\d+)$/.exec(url)
    if (unaFicha) {
      const id = Number(unaFicha[1])
      if (metodo === 'PATCH') return actualizar(id, body)
      if (metodo === 'DELETE') return baja(id)
      return ficha(id)
    }
    return json(404)
  })
}

type FetchMock = ReturnType<typeof simularFetch>

/** Pedidos hechos al fetch simulado como "MÉTODO url-sin-host". */
export function pedidos(fetchMock: FetchMock) {
  return fetchMock.mock.calls.map(
    ([input, init]) => `${init?.method ?? 'GET'} ${String(input).replace(/^https?:\/\/[^/]+/, '')}`,
  )
}

/** Body (ya parseado) de cada pedido con ese método. */
export function cuerpos(fetchMock: FetchMock, metodo: string) {
  return fetchMock.mock.calls
    .filter(([, init]) => init?.method === metodo)
    .map(([, init]) => JSON.parse(String(init?.body)) as unknown)
}
