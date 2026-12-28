import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, problema, renderConRutas } from '../../test/renderConRutas'
import { EstadisticasPage } from './EstadisticasPage'
import {
  AHORA,
  mesDiciembre,
  mesNoviembre,
  mesOctubre,
  mesVacio,
  pedidos,
  simularEstadisticas,
  turnosDeDiciembre,
} from './estadisticasDePrueba'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AHORA)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function renderizar(ruta = '/panel/estadisticas') {
  return renderConRutas(<EstadisticasPage />, { ruta, path: '/panel/estadisticas', auth: authDuenio() })
}

/** Simula diciembre completo: agenda, gastos y fijos. */
const simularDiciembre = (meses?: Parameters<typeof simularEstadisticas>[0]) =>
  simularEstadisticas({ turnos: turnosDeDiciembre(), ...meses })

/** Clase de color de una variación ("+20%"), dentro de `contenedor`. */
const colorDe = (texto: string, contenedor: HTMLElement = document.body) =>
  within(contenedor).getByText(texto).parentElement?.className

describe('EstadisticasPage', () => {
  it('muestra el resumen con la variación de cada número, verde si mejora y rojo si empeora', async () => {
    const fetchMock = simularDiciembre()
    renderizar()

    expect(
      await screen.findByText('$ 24.000', { normalizer: (t) => t.replace(/\s/g, ' ') }),
    ).toBeInTheDocument()
    // Ganancia +20% (mejora), ingresos +25% (mejora), gastos +30% (empeora), cortes 0% (igual).
    expect(await screen.findByText('+20%')).toBeInTheDocument()
    expect(colorDe('+20%')).toContain('text-disponible')
    expect(colorDe('+25%')).toContain('text-disponible')
    expect(colorDe('+30%')).toContain('text-aviso')
    expect(colorDe('0%')).toContain('text-apagado')
    expect(screen.getByText('sube 30% respecto del mes anterior')).toHaveClass('sr-only')
    expect(screen.getByText('Variación respecto del mes anterior')).toBeInTheDocument()
    // La mini de gastos lleva a Gastos.
    const gastos = screen.getAllByRole('link').find((link) => /^Gastos/.test(link.textContent ?? ''))
    expect(gastos).toHaveAttribute('href', '/panel/gastos')
    // El mes elegido, el anterior y el anteanterior; la agenda, los gastos y los fijos del mes.
    expect(pedidos(fetchMock, '/estadisticas/mes')).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/anio=2026&mes=12$/),
        expect.stringMatching(/anio=2026&mes=11$/),
        expect.stringMatching(/anio=2026&mes=10$/),
      ]),
    )
    expect(pedidos(fetchMock, '/api/v1/agenda')).toEqual([
      expect.stringMatching(/desde=2026-12-01&hasta=2026-12-31&incluirCancelados=false$/),
    ])
    expect(pedidos(fetchMock, '/api/v1/gastos?')).toEqual([
      expect.stringMatching(/desde=2026-12-01&hasta=2026-12-31$/),
    ])
    expect(pedidos(fetchMock, '/gastos-fijos/mes')).toEqual([expect.stringMatching(/anio=2026&mes=12$/)])
  })

  it('los cuatro números del resumen están una sola vez', async () => {
    simularDiciembre()
    renderizar()

    await screen.findByText('+20%')
    for (const texto of ['Ganancia neta', 'Ingresos', 'Gastos', 'Cortes', '+20%', '+25%', '+30%', '0%'])
      expect(screen.getAllByText(texto)).toHaveLength(1)
  })

  it('muestra la evolución de ingresos con el mejor día', async () => {
    simularDiciembre()
    renderizar()

    expect(
      await screen.findByRole('img', {
        name: /^Ingresos por día: \$\s50\.000 en el mes; el mejor día fue el 10, con \$\s24\.000$/,
      }),
    ).toBeInTheDocument()
    expect(screen.getByText(/^Mejor día: el 10, con \$\s24\.000$/)).toBeInTheDocument()
  })

  it('en el mes actual la línea de ingresos termina hoy; la etiqueta del mejor día sale de los datos', async () => {
    simularDiciembre()
    renderizar()

    const grafico = await screen.findByRole('img', { name: /^Ingresos por día/ })
    // Hoy es 10 de diciembre: un tramo por día del 1 al 10, ninguno después.
    const dias = [...grafico.querySelectorAll('title')].map((t) => t.textContent)
    expect(dias).toHaveLength(10)
    expect(dias.at(-1)).toMatch(/^Día 10:/)
    // El eje sigue siendo el mes entero.
    expect(within(grafico).getByText('31')).toBeInTheDocument()
    expect(screen.getByTestId('etiqueta-mejor-dia').textContent).toMatch(/^\$\s24\.000 · 10 Dic$/)
  })

  it('en un mes que ya pasó la línea llega al último día', async () => {
    simularDiciembre({ meses: { '2026-11': mesNoviembre() } })
    renderizar('/panel/estadisticas?mes=2026-11')

    const grafico = await screen.findByRole('img', { name: /^Ingresos por día/ })
    expect(grafico.querySelectorAll('title')).toHaveLength(30)
  })

  it('en "Días con más turnos" resalta todos los que empatan', async () => {
    const diasConMasTurnos = mesDiciembre().diasConMasTurnos.map((d) => ({
      ...d,
      completados: d.diaSemana === 1 || d.diaSemana === 4 ? 4 : d.diaSemana === 5 ? 2 : 0,
    }))
    simularDiciembre({ meses: { '2026-12': { ...mesDiciembre(), diasConMasTurnos } } })
    renderizar()

    const columnas = await screen.findByRole('img', { name: /^Turnos completados por día de la semana/ })
    const destacadas = [...columnas.querySelectorAll('[data-destacada]')].map(
      (c) => c.lastElementChild?.textContent,
    )
    expect(destacadas).toEqual(['Lun', 'Jue'])
  })

  it('muestra los gastos: fijos vs. variables, fijos pagados y pendientes, variables por categoría y cobertura', async () => {
    simularDiciembre()
    renderizar()

    expect(
      await screen.findByRole('img', {
        name: /^Gastos fijos y variables: Fijos \$\s20\.000, Variables \$\s6\.000$/,
      }),
    ).toBeInTheDocument()
    const fijos = await screen.findByRole('list', { name: 'Gastos fijos' })
    const [alquiler, internet] = within(fijos).getAllByRole('listitem')
    expect(alquiler).toHaveTextContent(/Alquiler\s*\$\s15\.000\s*Pagado/)
    expect(internet).toHaveTextContent(/Internet\s*\$\s5\.000\s*Pendiente/)
    const variables = await screen.findByRole('list', { name: 'Gastos variables por categoría' })
    expect(
      within(variables)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([expect.stringMatching(/^Insumos\$\s5\.000$/), expect.stringMatching(/^Limpieza\$\s1\.000$/)])
    expect(screen.getByRole('link', { name: 'Ver todos' })).toHaveAttribute('href', '/panel/gastos')
    expect(
      await screen.findByText(
        'Cubriste tus gastos fijos con 3 cortes. Desde el día 7, lo que entra ya es ganancia.',
      ),
    ).toBeInTheDocument()
  })

  it('no muestra la cobertura si todavía no alcanzan los cortes', async () => {
    simularDiciembre({
      meses: {
        '2026-12': { ...mesDiciembre(), coberturaFijos: { cortesParaCubrir: 6, cortesRealizados: 5 } },
      },
    })
    renderizar()

    await screen.findByRole('list', { name: 'Gastos fijos' })
    await screen.findByRole('img', { name: /^Servicios más pedidos/ })
    expect(screen.queryByText(/Cubriste tus gastos fijos/)).not.toBeInTheDocument()
  })

  it('muestra servicios más pedidos, días con más turnos y cancelados de los últimos 3 meses', async () => {
    simularDiciembre()
    renderizar()

    expect(
      await screen.findByRole('img', { name: 'Servicios más pedidos: Corte 4, Barba 1' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', {
        name: 'Turnos completados por día de la semana: Lun 1, Mar 0, Mié 0, Jue 4, Vie 0, Sáb 0, Dom 0',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('y 2 no vinieron sin avisar')).toBeInTheDocument()
    // Cancelados: 3 contra 4 es una mejora.
    expect(await screen.findByText('−25%')).toBeInTheDocument()
    expect(colorDe('−25%')).toContain('text-disponible')
    expect(
      await screen.findByRole('img', {
        name: 'Turnos cancelados en los últimos 3 meses: Oct 1, Nov 4, Dic 3',
      }),
    ).toBeInTheDocument()
  })

  it('no inventa variación si el mes anterior está en 0', async () => {
    simularDiciembre({
      meses: {
        '2026-12': {
          ...mesDiciembre(),
          mesAnterior: { anio: 2026, mes: 11, facturacion: 0, cortes: 0 },
        },
        '2026-11': mesVacio(2026, 11),
        '2026-10': mesOctubre(),
      },
    })
    renderizar()

    await screen.findByRole('img', { name: /^Servicios más pedidos/ })
    expect(screen.queryByText(/%$/)).not.toBeInTheDocument()
  })

  it('cambia de mes con el selector: lo pone en la URL y pide ese mes y los dos anteriores', async () => {
    const fetchMock = simularDiciembre()
    const { router } = renderizar()

    const selector = await screen.findByRole('combobox', { name: 'Mes' })
    expect(selector).toHaveValue('2026-12')
    // El actual y los 11 anteriores; los de otro año, con el año.
    const opciones = within(selector).getAllByRole('option')
    expect(opciones).toHaveLength(12)
    expect(opciones[0]).toHaveTextContent('Diciembre')
    expect(opciones[11]).toHaveTextContent('Enero')
    // Que termine de cargar diciembre (la agenda se pide después del mes) antes de contar los pedidos.
    await screen.findByRole('img', { name: /^Servicios más pedidos/ })
    fetchMock.mockClear()

    await userEvent.selectOptions(selector, '2026-11')

    expect(router.state.location.search).toBe('?mes=2026-11')
    // La ganancia de noviembre.
    await screen.findAllByText('$ 20.000', { normalizer: (t) => t.replace(/\s/g, ' ') })
    expect(pedidos(fetchMock, '/estadisticas/mes')).toEqual(
      expect.arrayContaining([expect.stringMatching(/anio=2026&mes=9$/)]),
    )
    expect(pedidos(fetchMock, '/api/v1/agenda')).toEqual([
      expect.stringMatching(/desde=2026-11-01&hasta=2026-11-30&/),
    ])

    // Volver al actual saca el parámetro.
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Mes' }), '2026-12')
    expect(router.state.location.search).toBe('')
  })

  it('lee el mes de la URL; uno que no se puede elegir muestra el actual', async () => {
    simularDiciembre({ meses: { '2026-11': mesNoviembre() } })
    renderizar('/panel/estadisticas?mes=2026-11')
    expect(await screen.findByRole('combobox', { name: 'Mes' })).toHaveValue('2026-11')
  })

  it('un mes de la URL que no se puede elegir muestra el actual', async () => {
    simularDiciembre()
    renderizar('/panel/estadisticas?mes=2027-01')
    expect(await screen.findByRole('combobox', { name: 'Mes' })).toHaveValue('2026-12')
  })

  it('un mes sin datos muestra el vacío', async () => {
    simularEstadisticas({ meses: {} })
    renderizar()

    expect(
      await screen.findByRole('heading', { name: 'Todavía no hay datos de este mes' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Ganancia neta')).not.toBeInTheDocument()
  })

  it('si falla el mes muestra el error con "Probá de nuevo"', async () => {
    simularEstadisticas({ meses: { '2026-12': () => problema(500) } })
    renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Detalle 500')
    expect(screen.getByRole('button', { name: 'Probá de nuevo' })).toBeEnabled()
  })
})
