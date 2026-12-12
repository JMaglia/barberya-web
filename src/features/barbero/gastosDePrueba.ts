import type {
  CategoriaGastoResponse,
  FijosDelMesResponse,
  GastoFijoDelMes,
  GastoResponse,
  HistorialProveedorResponse,
  ProveedorResponse,
} from '../../api/types'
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

/** Fijo pagado este mes (el pago es `alquiler`). */
export const fijoAlquiler: GastoFijoDelMes = {
  gastoFijoId: 1,
  concepto: 'Alquiler',
  monto: 100000,
  diaDelMes: 14,
  activo: true,
  estado: 'PAGADO',
  pago: { gastoId: 9, monto: 100000, fecha: '2026-12-14' },
}
export const fijoLuz: GastoFijoDelMes = {
  gastoFijoId: 2,
  concepto: 'Luz',
  monto: 30000,
  diaDelMes: 10,
  activo: true,
  estado: 'PENDIENTE',
  pago: null,
}
export const fijoInternet: GastoFijoDelMes = {
  ...fijoLuz,
  gastoFijoId: 3,
  concepto: 'Internet',
  monto: 15000.5,
  diaDelMes: 20,
}
/** Dado de baja, pero con un pago este mes: aparece igual. */
export const fijoSeguro: GastoFijoDelMes = {
  gastoFijoId: 4,
  concepto: 'Seguro',
  monto: 8000,
  diaDelMes: 5,
  activo: false,
  estado: 'PAGADO',
  pago: { gastoId: 10, monto: 8000, fecha: '2026-12-05' },
}

export const FIJOS_DEL_MES: FijosDelMesResponse = {
  anio: 2026,
  mes: 12,
  totalPagado: 108000,
  totalPendiente: 45000.5,
  fijos: [fijoSeguro, fijoLuz, fijoAlquiler, fijoInternet],
}

export const proveedorSur: ProveedorResponse = {
  id: 7,
  nombre: 'Distribuidora Sur',
  rubro: 'Insumos',
  telefono: '11 4444 4444',
  email: 'ventas@sur.com',
  notas: null,
  activo: true,
}
export const proveedorNorte: ProveedorResponse = {
  id: 8,
  nombre: 'Mayorista Norte',
  rubro: null,
  telefono: null,
  email: null,
  notas: null,
  activo: false,
}

/** Todos, como los manda `incluirInactivos=true` (activos primero). */
export const PROVEEDORES = [proveedorSur, proveedorNorte]

export const HISTORIAL_SUR: HistorialProveedorResponse = {
  proveedor: { id: 7, nombre: 'Distribuidora Sur', activo: true },
  totalGastado: 24500,
  cantidadCompras: 2,
  gastos: [
    { ...navajas, proveedor: { id: 7, nombre: 'Distribuidora Sur', activo: true } },
    { ...tijera, proveedor: { id: 7, nombre: 'Distribuidora Sur', activo: true } },
  ],
}

type Responder = (url: string, metodo: string, body: unknown) => Response | undefined

type Opciones = {
  gastos?: GastoResponse[]
  categorias?: CategoriaGastoResponse[]
  fijosDelMes?: FijosDelMesResponse
  /** Todos (activos e inactivos). */
  proveedores?: ProveedorResponse[]
  historial?: HistorialProveedorResponse
  responder?: Responder
}

/**
 * Backend de gastos: barbería, gastos, categorías, fijos y proveedores. `responder` puede contestar antes (devolviendo
 * una Response) un pedido puntual; si devuelve undefined, sigue la respuesta por defecto.
 */
export function simularGastos({
  gastos = GASTOS,
  categorias = CATEGORIAS,
  fijosDelMes = FIJOS_DEL_MES,
  proveedores = PROVEEDORES,
  historial = HISTORIAL_SUR,
  responder,
}: Opciones = {}) {
  return simularFetch((url, metodo, body) => {
    const propia = responder?.(url, metodo, body)
    if (propia) return propia
    if (url.endsWith('/api/v1/barberia')) return json(200, barberiaDePrueba)
    const id = Number(url.split('/').pop())
    // Antes que /api/v1/gastos, que también es prefijo de /api/v1/gastos-fijos.
    if (url.includes('/api/v1/gastos-fijos')) return responderFijo(url, metodo, body, fijosDelMes)
    if (url.includes('/api/v1/proveedores'))
      return responderProveedor(url, metodo, body, proveedores, historial)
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

function responderFijo(url: string, metodo: string, body: unknown, delMes: FijosDelMesResponse) {
  if (url.endsWith('/gastos-fijos/mes')) return json(200, delMes)
  const [, idTexto, pagos] = /gastos-fijos\/(\d+)(\/pagos)?/.exec(url) ?? []
  const id = Number(idTexto)
  const fijo = delMes.fijos.find((f) => f.gastoFijoId === id) ?? fijoLuz
  if (metodo === 'DELETE') return json(204)
  if (pagos) {
    const datos = body as { monto: number; fecha: string }
    return json(201, {
      ...alquiler,
      id: 60,
      descripcion: fijo.concepto,
      monto: datos.monto,
      fecha: datos.fecha,
      categoria: null,
      gastoFijoId: id,
    })
  }
  const plantilla = {
    id: fijo.gastoFijoId,
    concepto: fijo.concepto,
    monto: fijo.monto,
    diaDelMes: fijo.diaDelMes,
  }
  if (metodo === 'POST') return json(201, { id: 99, activo: true, ...(body as object) })
  return json(200, { ...plantilla, activo: true, ...(body as object) })
}

function responderProveedor(
  url: string,
  metodo: string,
  body: unknown,
  proveedores: ProveedorResponse[],
  historial: HistorialProveedorResponse,
) {
  if (metodo === 'GET' && url.includes('incluirInactivos=')) {
    return json(
      200,
      url.includes('incluirInactivos=true') ? proveedores : proveedores.filter((p) => p.activo),
    )
  }
  const id = Number(/proveedores\/(\d+)/.exec(url)?.[1])
  const anterior = proveedores.find((p) => p.id === id) ?? proveedorSur
  if (url.endsWith('/gastos')) return json(200, historial)
  if (url.endsWith('/reactivar')) return json(200, { ...anterior, activo: true })
  if (metodo === 'DELETE') return json(204)
  if (metodo === 'POST') {
    return json(201, {
      id: 99,
      rubro: null,
      telefono: null,
      email: null,
      notas: null,
      activo: true,
      ...(body as object),
    })
  }
  const cambios = Object.fromEntries(
    Object.entries(body as Record<string, string>).map(([campo, valor]) => [
      campo,
      valor === '' ? null : valor,
    ]),
  )
  return json(200, { ...anterior, ...cambios })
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
