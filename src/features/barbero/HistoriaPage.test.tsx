import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  authDuenio,
  barberiaDePrueba,
  json,
  problema,
  renderConRutas,
  simularFetch,
  urlsPedidas,
} from '../../test/renderConRutas'
import { HistoriaPage } from './HistoriaPage'
import { PanelLayout } from './PanelLayout'

const HOY = '2027-01-02'
const LINK = `${window.location.origin}/barberia-lucas`
const AVISO = 'Te copiamos tu link: pegalo en el sticker de Enlace de Instagram'

/** Lo que se escribió en el canvas (jsdom no dibuja). */
let escrito: string[]

beforeEach(() => {
  escrito = []
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${HOY}T09:00:00-03:00`) })
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (valores, clave: string) => {
      if (clave in valores) return valores[clave]
      if (clave === 'measureText') return (texto: string) => ({ width: texto.length * 10 })
      if (clave === 'fillText') return (texto: string) => void escrito.push(texto)
      if (clave === 'createImageData') return () => ({ data: new Uint8ClampedArray(16) })
      if (clave === 'createRadialGradient') return () => ({ addColorStop: () => {} })
      return () => undefined
    },
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never)
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((listo) =>
    listo(new Blob(['png'], { type: 'image/png' })),
  )
  Object.defineProperty(document, 'fonts', { value: { load: vi.fn(async () => []) }, configurable: true })
  URL.createObjectURL = vi.fn(() => 'blob:historia')
  URL.revokeObjectURL = vi.fn()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  for (const clave of ['share', 'canShare']) Reflect.deleteProperty(navigator, clave)
  for (const clave of ['createObjectURL', 'revokeObjectURL']) Reflect.deleteProperty(URL, clave)
  Reflect.deleteProperty(document, 'fonts')
})

const servicios = [
  { id: 1, nombre: 'Corte y barba', descripcion: null, duracionMin: 60, precio: 15000 },
  { id: 2, nombre: 'Corte', descripcion: null, duracionMin: 30, precio: 10000 },
]

/** `cantidad` turnos libres de media hora desde las 10:00. */
const turnos = (cantidad: number) =>
  Array.from({ length: cantidad }, (_, i) => {
    const hora = `${10 + Math.floor(i / 2)}:${i % 2 ? '30' : '00'}`
    return `${HOY}T${hora}:00-03:00`
  })

function simular(horarios: string[], serviciosActivos = servicios) {
  return simularFetch((url) => {
    if (url.endsWith('/api/v1/barberia')) return json(200, barberiaDePrueba)
    if (url.endsWith('/servicios')) return json(200, serviciosActivos)
    if (url.includes('/disponibilidad')) {
      return json(200, {
        zonaHoraria: barberiaDePrueba.zonaHoraria,
        duracionMin: 30,
        dias: [{ fecha: HOY, horarios }],
      })
    }
    return json(404)
  })
}

const renderizar = () => renderConRutas(<HistoriaPage />, { ruta: '/panel/historia', auth: authDuenio() })
const boton = () => screen.findByRole('button', { name: 'Compartir en Instagram' })
// Los horarios también van letra por letra.
const horasEscritas = () => escrito.join('').match(/\d\d:\d\d/g)

describe('HistoriaPage: la imagen', () => {
  it('sin turnos no arma la historia', async () => {
    simular([])
    renderizar()
    expect(await screen.findByText('No te quedan turnos libres hoy 🙌')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Compartir en Instagram' })).not.toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(escrito).toEqual([])
  })

  it('sin servicios activos, tampoco', async () => {
    const fetchMock = simular(turnos(3), [])
    renderizar()
    expect(await screen.findByText('No te quedan turnos libres hoy 🙌')).toBeInTheDocument()
    expect(urlsPedidas(fetchMock).some((url) => url.includes('/disponibilidad'))).toBe(false)
  })

  it('pide solo hoy, con el servicio más corto', async () => {
    const fetchMock = simular(turnos(3))
    renderizar()
    await boton()
    expect(urlsPedidas(fetchMock).at(-1)).toMatch(
      new RegExp(`/barberia-lucas/disponibilidad\\?servicioId=2&desde=${HOY}&hasta=${HOY}$`),
    )
  })

  it.each([
    [3, 3, null],
    [9, 9, null],
    [12, 9, '+3 más en el link'],
  ])('con %i turnos muestra %i', async (total, visibles, resto) => {
    simular(turnos(total))
    renderizar()
    expect(await screen.findByRole('img')).toHaveAccessibleName(/turnos libres a las 10:00, 10:30, 11:00/)
    expect(horasEscritas()).toEqual(
      turnos(total)
        .slice(0, visibles)
        .map((t) => t.slice(11, 16)),
    )
    expect(escrito.filter((texto) => texto.startsWith('+'))).toEqual(resto ? [resto] : [])
    // Sin Instagram en la API, va el link corto.
    expect(escrito).toContain(`${window.location.host}/barberia-lucas`)
    // La fecha y el nombre van letra por letra.
    expect(escrito.join('')).toMatch(/SÁB 2 ENEBARBERÍA LUCAS¿TECORTÁSHOY\?/)
  })

  it('si falla la carga, muestra el error y deja reintentar', async () => {
    simularFetch((url) => (url.endsWith('/api/v1/barberia') ? json(200, barberiaDePrueba) : problema(500)))
    renderizar()
    expect(await screen.findByText('Detalle 500')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Probá de nuevo' })).toBeInTheDocument()
  })
})

describe('HistoriaPage: compartir', () => {
  /** Celular que comparte archivos. */
  function simularCelular(share: () => Promise<void>, puede = true) {
    vi.stubGlobal('matchMedia', (media: string) => ({
      matches: media === '(pointer: coarse)',
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    const mock = vi.fn(share)
    Object.defineProperty(navigator, 'share', { value: mock, configurable: true })
    Object.defineProperty(navigator, 'canShare', { value: () => puede, configurable: true })
    return mock
  }

  /** Espía la descarga: el nombre del archivo de cada click en un link. */
  function espiarDescargas() {
    const nombres: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      nombres.push(this.download)
    })
    return nombres
  }

  async function tocar(copiar: () => Promise<void> = async () => {}) {
    // setup() instala el clipboard de user-event en jsdom: va antes del spy.
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(copiar)
    simular(turnos(3))
    renderizar()
    await user.click(await boton())
    return writeText
  }

  it('en el celular copia el link, avisa y después abre el menú con el PNG', async () => {
    const pasos: string[] = []
    const share = simularCelular(async () => void pasos.push('compartir'))
    const descargas = espiarDescargas()
    const writeText = await tocar(async () => void pasos.push('copiar'))

    await waitFor(() => expect(pasos).toEqual(['copiar', 'compartir']))
    expect(writeText).toHaveBeenCalledWith(LINK)
    expect(screen.getByText(AVISO)).toBeInTheDocument()
    const [{ files }] = share.mock.calls[0] as unknown as [{ files: File[] }]
    expect(files[0]).toMatchObject({ name: `historia-turnos-${HOY}.png`, type: 'image/png' })
    expect(descargas).toEqual([])
  })

  it.each([
    ['cerrar el menú no avisa ni descarga', 'AbortError', []],
    ['si el navegador no pudo, la descarga', 'NotAllowedError', [`historia-turnos-${HOY}.png`]],
  ])('%s', async (_, nombre, esperado) => {
    const share = simularCelular(() => Promise.reject(new DOMException('no', nombre)))
    const descargas = espiarDescargas()
    await tocar()
    await waitFor(() => expect(share).toHaveBeenCalled())
    await waitFor(() => expect(descargas).toEqual(esperado))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('en la compu (o si no puede compartir archivos) descarga el PNG y copia el link', async () => {
    const descargas = espiarDescargas()
    const writeText = await tocar()
    await waitFor(() => expect(descargas).toEqual([`historia-turnos-${HOY}.png`]))
    expect(writeText).toHaveBeenCalledWith(LINK)
    expect(screen.getByText(AVISO)).toBeInTheDocument()
  })

  it('un celular que no comparte archivos también descarga', async () => {
    const share = simularCelular(async () => {}, false)
    const descargas = espiarDescargas()
    await tocar()
    await waitFor(() => expect(descargas).toHaveLength(1))
    expect(share).not.toHaveBeenCalled()
  })

  it('si no se pudo copiar el link, lo dice y comparte igual', async () => {
    const descargas = espiarDescargas()
    await tocar(() => Promise.reject(new Error('no')))
    expect(await screen.findByRole('alert')).toHaveTextContent(/No pudimos copiar tu link/)
    expect(screen.queryByText(AVISO)).not.toBeInTheDocument()
    expect(descargas).toHaveLength(1)
  })
})

describe('HistoriaPage: la opción en los menús', () => {
  const opcion = { name: 'Subir historia con turnos' }

  it('está en el menú del celular y en el lateral, como una opción común', async () => {
    simular([])
    renderConRutas(<PanelLayout />, { ruta: '/panel', auth: authDuenio() })
    const lateral = within(screen.getByRole('navigation', { name: 'Menú del panel' }))
    await userEvent.click(screen.getByRole('button', { name: 'Menú' }))
    const celular = within(screen.getByRole('dialog', { name: 'Menú' }))

    for (const [menu, comun] of [
      [lateral, 'Gastos'],
      [celular, 'Gastos'],
    ] as const) {
      const link = menu.getByRole('link', opcion)
      expect(link).toHaveAttribute('href', '/panel/historia')
      // Nada más que el texto, y las mismas clases que otra opción: sin "Nuevo", badge ni resaltado.
      expect(link).toHaveTextContent(/^Subir historia con turnos$/)
      expect(link.className).toBe(menu.getByRole('link', { name: comun }).className)
    }
  })

  it('en su pantalla queda marcada en el menú lateral', () => {
    simular([])
    renderConRutas(<PanelLayout />, { ruta: '/panel/historia', auth: authDuenio() })
    expect(screen.getByRole('link', opcion)).toHaveAttribute('aria-current', 'page')
  })
})
