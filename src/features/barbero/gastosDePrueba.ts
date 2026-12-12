import type { CategoriaGastoResponse, GastoResponse } from '../../api/types'
import { barberiaDePrueba, json, simularFetch } from '../../test/renderConRutas'

// Datos y backend simulado de los tests de gastos.

/** Martes 15 de diciembre de 2026, 12:00 en Buenos Aires. */
export const AHORA = new Date('2026-12-15T15:00:00Z')

export const CATEGORIAS: CategoriaGastoResponse[] = [
  { id: 2, nombre: 'Herramientas' },
  { id: 1, nombre: 'Insumos' },
  { id: 3, nombre: 'Limpieza' },
  { id: 4, nombre: 'Otros' },
]

export const navajas: GastoResponse = {
  id: 3,
  descripcion: 'Navajas',
  monto: 4500,
  fecha: '2026-12-15',
  cantidad: 3,
  precioUnitario: 1500,
  categoria: { id: 1, nombre: 'Insumos' },
  proveedor: null,
  esFijo: false,
  gastoFijoId: null,
}
export const lavandina: GastoResponse = {
  ...navajas,
  id: 2,
  descripcion: 'Lavandina',
  monto: 1200.5,
  cantidad: null,
  precioUnitario: null,
  categoria: { id: 3, nombre: 'Limpieza' },
}
export const tijera: GastoResponse = {
  ...navajas,
  id: 1,
  descripcion: 'Tijera',
  monto: 20000,
  fecha: '2026-12-14',
  cantidad: null,
  precioUnitario: null,
  categoria: { id: 2, nombre: 'Herramientas' },
}
/** Fijo pagado: suma en el total pero no se lista en "Gastos variables". */
export const alquiler: GastoResponse = {
  ...tijera,
  id: 9,
  descripcion: 'Alquiler',
  monto: 100000,
  categoria: { id: 4, nombre: 'Otros' },
  esFijo: true,
  gastoFijoId: 1,
}

export const GASTOS = [navajas, lavandina, tijera, alquiler]

type Responder = (url: string, metodo: string, body: unknown) => Response | undefined

/**
 * Backend de gastos: barbería, gastos y categorías. `responder` puede contestar antes (devolviendo una Response) un
 * pedido puntual; si devuelve undefined, sigue la respuesta por defecto.
 */
export function simularGastos({
  gastos = GASTOS,
  categorias = CATEGORIAS,
  responder,
}: { gastos?: GastoResponse[]; categorias?: CategoriaGastoResponse[]; responder?: Responder } = {}) {
  return simularFetch((url, metodo, body) => {
    const propia = responder?.(url, metodo, body)
    if (propia) return propia
    if (url.endsWith('/api/v1/barberia')) return json(200, barberiaDePrueba)
    const id = Number(url.split('/').pop())
    if (url.includes('/api/v1/categorias-gasto')) {
      if (metodo === 'GET') return json(200, categorias)
      if (metodo === 'POST') return json(201, { id: 99, ...(body as object) })
      if (metodo === 'PATCH') return json(200, { id, ...(body as object) })
      return json(204)
    }
    if (url.includes('/api/v1/gastos')) {
      if (metodo === 'GET') return json(200, gastos)
      if (metodo === 'DELETE') return json(204)
      const datos = body as { categoriaId?: number }
      const pedida = CATEGORIAS.find((c) => c.id === datos.categoriaId)
      if (metodo === 'POST') {
        return json(201, {
          ...navajas,
          id: 50,
          cantidad: null,
          precioUnitario: null,
          ...(body as object),
          categoria: pedida ?? navajas.categoria,
        })
      }
      const anterior = gastos.find((g) => g.id === id) ?? navajas
      return json(200, { ...anterior, ...(body as object), categoria: pedida ?? anterior.categoria })
    }
    return json(404)
  })
}

/** Pedidos hechos con ese método: URL y body parseado. */
export function pedidos(fetchMock: ReturnType<typeof simularFetch>, metodo: string) {
  return fetchMock.mock.calls
    .filter(([, init]) => (init?.method ?? 'GET') === metodo)
    .map(([input, init]) => ({
      url: String(input),
      body: typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined,
    }))
}
