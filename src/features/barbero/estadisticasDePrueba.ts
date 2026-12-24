// Datos y backend simulado para los tests de Inicio y Estadísticas. Solo se importa desde tests.
import type {
  AgendaResponse,
  DiaAgenda,
  EstadisticasHoyResponse,
  EstadisticasMesResponse,
  FijosDelMesResponse,
  GastoResponse,
  PlanResponse,
  SuscripcionResponse,
  TurnoAgendaResponse,
} from '../../api/types'
import { sumarDias } from '../../lib/fechasEnZona'
import { barberiaDePrueba, json, simularFetch } from '../../test/renderConRutas'

/** Jueves 10 de diciembre de 2026, 09:00 en Buenos Aires (como en la agenda). */
export const AHORA = new Date('2026-12-10T12:00:00Z')
export const HOY = '2026-12-10'

export function turnoEl(
  id: number,
  fecha: string,
  inicio: string,
  fin: string,
  datos: Partial<TurnoAgendaResponse> = {},
): TurnoAgendaResponse {
  return {
    id,
    inicio: `${fecha}T${inicio}:00-03:00`,
    fin: `${fecha}T${fin}:00-03:00`,
    estado: 'CONFIRMADO',
    precio: 10000,
    servicio: { nombre: 'Corte', duracionMin: 30 },
    cliente: { nombre: 'Juan Pérez', telefono: null },
    canceladoPor: null,
    puedeMarcarAusente: true,
    ausenteHasta: `${sumarDias(fecha, 7)}T${fin}:00-03:00`,
    ...datos,
  }
}

/**
 * Hoy a las 09:00: Pedro ya se completó, Juan terminó a las 08:30 sin marcarlo, Lucía está en curso y quedan Ana y
 * Marta.
 */
export const turnosDeHoy = (): TurnoAgendaResponse[] => [
  turnoEl(1, HOY, '07:00', '07:30', {
    estado: 'COMPLETADO',
    cliente: { nombre: 'Pedro Ruiz', telefono: null },
  }),
  turnoEl(2, HOY, '08:00', '08:30'),
  turnoEl(3, HOY, '08:45', '09:15', { cliente: { nombre: 'Lucía Fernández', telefono: null } }),
  turnoEl(5, HOY, '12:00', '12:30', { cliente: { nombre: 'Marta Díaz', telefono: null } }),
  turnoEl(4, HOY, '11:00', '11:45', {
    servicio: { nombre: 'Barba', duracionMin: 45 },
    cliente: { nombre: 'Ana Gómez', telefono: null },
  }),
]

export const resumenDeHoy = (): EstadisticasHoyResponse => ({
  fecha: HOY,
  turnos: { total: 5, completados: 2, pendientes: 4 },
  facturado: 24000,
  proximoTurno: { inicio: `${HOY}T11:00:00-03:00`, cliente: 'Ana Gómez', servicio: 'Barba' },
})

const completado = { estado: 'COMPLETADO' as const }

/**
 * Diciembre: 5 cortes por $ 50.000. El 3 (jueves) Corte y Barba; el 7 (lunes) un Corte, que es el tercero; el 10
 * (jueves) dos Cortes por $ 24.000, el mejor día. Más un confirmado que no cuenta.
 */
export const turnosDeDiciembre = (): Record<string, TurnoAgendaResponse[]> => ({
  '2026-12-03': [
    turnoEl(11, '2026-12-03', '10:00', '10:30', completado),
    turnoEl(12, '2026-12-03', '11:00', '11:45', {
      ...completado,
      precio: 6000,
      servicio: { nombre: 'Barba', duracionMin: 45 },
    }),
  ],
  '2026-12-07': [turnoEl(13, '2026-12-07', '10:00', '10:30', completado)],
  '2026-12-10': [
    turnoEl(14, HOY, '07:00', '07:30', completado),
    turnoEl(15, HOY, '08:00', '08:30', { ...completado, precio: 14000 }),
    turnoEl(16, HOY, '11:00', '11:30'),
  ],
})

/** Un mes sin nada (EV4). */
export function mesVacio(anio: number, mes: number): EstadisticasMesResponse {
  const anterior = mes === 1 ? { anio: anio - 1, mes: 12 } : { anio, mes: mes - 1 }
  return {
    anio,
    mes,
    facturacion: 0,
    cortes: 0,
    ticketPromedio: null,
    cancelados: 0,
    noVinieron: 0,
    diasConMasTurnos: Array.from({ length: 7 }, (_, diaSemana) => ({ diaSemana, completados: 0 })),
    gastos: { fijos: { total: 0, pagado: 0, pendiente: 0 }, variables: 0, total: 0 },
    resultado: 0,
    coberturaFijos: { cortesParaCubrir: null, cortesRealizados: 0 },
    mesAnterior: { ...anterior, facturacion: 0, cortes: 0 },
  }
}

/**
 * Diciembre contra noviembre: ingresos +25% y ganancia +20% (mejoran), gastos +30% (empeora), cortes 0%,
 * cancelados −25% (mejora). Con 3 cortes se cubren los fijos.
 */
export const mesDiciembre = (): EstadisticasMesResponse => ({
  ...mesVacio(2026, 12),
  facturacion: 50000,
  cortes: 5,
  ticketPromedio: 10000,
  cancelados: 3,
  noVinieron: 2,
  diasConMasTurnos: [
    { diaSemana: 0, completados: 0 },
    { diaSemana: 1, completados: 1 },
    { diaSemana: 2, completados: 0 },
    { diaSemana: 3, completados: 0 },
    { diaSemana: 4, completados: 4 },
    { diaSemana: 5, completados: 0 },
    { diaSemana: 6, completados: 0 },
  ],
  gastos: { fijos: { total: 20000, pagado: 15000, pendiente: 5000 }, variables: 6000, total: 26000 },
  resultado: 24000,
  coberturaFijos: { cortesParaCubrir: 3, cortesRealizados: 5 },
  mesAnterior: { anio: 2026, mes: 11, facturacion: 40000, cortes: 5 },
})

export const mesNoviembre = (): EstadisticasMesResponse => ({
  ...mesVacio(2026, 11),
  facturacion: 40000,
  cortes: 5,
  ticketPromedio: 8000,
  cancelados: 4,
  gastos: { fijos: { total: 20000, pagado: 20000, pendiente: 0 }, variables: 0, total: 20000 },
  resultado: 20000,
  coberturaFijos: { cortesParaCubrir: 3, cortesRealizados: 5 },
  mesAnterior: { anio: 2026, mes: 10, facturacion: 0, cortes: 0 },
})

export const mesOctubre = (): EstadisticasMesResponse => ({ ...mesVacio(2026, 10), cancelados: 1 })

function gasto(id: number, monto: number, categoria: string | null, esFijo = false): GastoResponse {
  return {
    id,
    descripcion: `Gasto ${id}`,
    monto,
    fecha: '2026-12-05',
    cantidad: null,
    precioUnitario: null,
    categoria: categoria === null ? null : { id: id * 10, nombre: categoria },
    proveedor: null,
    esFijo,
    gastoFijoId: esFijo ? 1 : null,
  }
}

/** Variables: Insumos $ 5.000 (en dos) y Limpieza $ 1.000. El alquiler pagado es un fijo y no cuenta acá. */
export const gastosDeDiciembre = (): GastoResponse[] => [
  gasto(1, 4000, 'Insumos'),
  gasto(2, 1000, 'Limpieza'),
  gasto(3, 1000, 'Insumos'),
  gasto(4, 15000, null, true),
]

export const fijosDeDiciembre = (): FijosDelMesResponse => ({
  anio: 2026,
  mes: 12,
  totalPagado: 15000,
  totalPendiente: 5000,
  fijos: [
    {
      gastoFijoId: 1,
      concepto: 'Alquiler',
      monto: 15000,
      diaDelMes: 5,
      activo: true,
      estado: 'PAGADO',
      pago: { gastoId: 4, monto: 15000, fecha: '2026-12-05' },
    },
    {
      gastoFijoId: 2,
      concepto: 'Internet',
      monto: 5000,
      diaDelMes: 20,
      activo: true,
      estado: 'PENDIENTE',
      pago: null,
    },
  ],
})

type Opciones = {
  /** Turnos de la agenda por fecha local. */
  turnos?: Record<string, TurnoAgendaResponse[]>
  hoy?: () => Response
  /** /estadisticas/mes por "YYYY-MM"; un mes que no está responde vacío. */
  meses?: Record<string, EstadisticasMesResponse | (() => Response)>
  gastos?: GastoResponse[]
  fijos?: FijosDelMesResponse
  /** GET /suscripcion (el aviso de prueba de Inicio). Por defecto, activa: sin aviso. */
  suscripcion?: () => Response
}

const planBasico: PlanResponse = {
  codigo: 'BASICO',
  nombre: 'Básico',
  precioMensual: 24000,
  funciones: ['RESERVAS_ONLINE', 'AGENDA', 'TURNOS', 'CLIENTES'],
}
const planPro: PlanResponse = {
  codigo: 'PRO',
  nombre: 'Pro',
  precioMensual: 40000,
  funciones: [...planBasico.funciones, 'GASTOS', 'PROVEEDORES', 'CATEGORIAS_GASTO', 'ESTADISTICAS_MES'],
}

/** GET /planes, en el orden del backend (del más barato al más caro). */
export const planesDePrueba = (): PlanResponse[] => [planBasico, planPro]

/** Suscripción de `barberiaDePrueba`: en prueba de Pro con 14 días, salvo lo que se pise. */
export const suscripcionDePrueba = (datos: Partial<SuscripcionResponse> = {}): SuscripcionResponse => ({
  plan: planPro.nombre,
  precioMensual: planPro.precioMensual,
  estado: 'PRUEBA',
  fechaFin: '2026-12-24',
  diasRestantes: 14,
  zonaHoraria: 'America/Argentina/Buenos_Aires',
  codigoPlan: planPro.codigo,
  funciones: planPro.funciones,
  ...datos,
})

/** Backend de Inicio y Estadísticas: barbería, agenda, /estadisticas, gastos y fijos (de diciembre). */
export function simularEstadisticas({
  turnos = { [HOY]: turnosDeHoy() },
  hoy = () => json(200, resumenDeHoy()),
  meses = { '2026-12': mesDiciembre(), '2026-11': mesNoviembre(), '2026-10': mesOctubre() },
  gastos = gastosDeDiciembre(),
  fijos = fijosDeDiciembre(),
  suscripcion = () =>
    json(200, suscripcionDePrueba({ estado: 'ACTIVA', fechaFin: '2027-01-10', diasRestantes: 31 })),
}: Opciones = {}) {
  return simularFetch((url) => {
    if (url.endsWith('/api/v1/barberia')) return json(200, barberiaDePrueba)
    if (url.endsWith('/api/v1/suscripcion')) return suscripcion()
    if (url.endsWith('/api/v1/estadisticas/hoy')) return hoy()
    const mes = /\/api\/v1\/estadisticas\/mes\?anio=(\d+)&mes=(\d+)$/.exec(url)
    if (mes) {
      const anio = Number(mes[1])
      const numero = Number(mes[2])
      const propio = meses[`${anio}-${String(numero).padStart(2, '0')}`]
      if (typeof propio === 'function') return propio()
      return json(200, propio ?? mesVacio(anio, numero))
    }
    const fijosMes = /\/api\/v1\/gastos-fijos\/mes\?anio=(\d+)&mes=(\d+)$/.exec(url)
    if (fijosMes) {
      const esDiciembre = fijosMes[1] === '2026' && fijosMes[2] === '12'
      return json(
        200,
        esDiciembre
          ? fijos
          : {
              anio: Number(fijosMes[1]),
              mes: Number(fijosMes[2]),
              totalPagado: 0,
              totalPendiente: 0,
              fijos: [],
            },
      )
    }
    const gastosRango = /\/api\/v1\/gastos\?desde=([\d-]+)&hasta=([\d-]+)$/.exec(url)
    if (gastosRango) return json(200, gastosRango[1].startsWith('2026-12') ? gastos : [])
    const agenda = /\/api\/v1\/agenda\?desde=([\d-]+)&hasta=([\d-]+)/.exec(url)
    if (agenda) {
      const dias: DiaAgenda[] = []
      for (let fecha = agenda[1]; fecha <= agenda[2]; fecha = sumarDias(fecha, 1)) {
        dias.push({ fecha, turnos: [...(turnos[fecha] ?? [])], bloqueos: [] })
      }
      const respuesta: AgendaResponse = { zonaHoraria: barberiaDePrueba.zonaHoraria, dias }
      return json(200, respuesta)
    }
    return json(404)
  })
}

/** URLs pedidas que contienen `parte`. */
export function pedidos(fetchMock: ReturnType<typeof simularFetch>, parte: string) {
  return fetchMock.mock.calls.map(([input]) => String(input)).filter((url) => url.includes(parte))
}
