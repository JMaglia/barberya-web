import { cleanup, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FranjaHoraria, ServicioResponse } from '../../api/types'
import { limpiarDispositivo, simularDispositivo, UA } from '../../test/dispositivo'
import {
  authDuenio,
  barberiaDePrueba,
  json,
  problema,
  renderConRutas,
  rutaActual,
  simularFetch,
  urlsPedidas,
} from '../../test/renderConRutas'
import { ConfiguracionPage } from './ConfiguracionPage'

afterEach(() => {
  vi.unstubAllGlobals()
  // navigator.share no existe en jsdom: algunos tests lo definen.
  Reflect.deleteProperty(navigator, 'share')
  localStorage.clear()
  delete document.documentElement.dataset.tema
})

function renderizar(auth = authDuenio()) {
  return renderConRutas(<ConfiguracionPage />, { ruta: '/panel/configuracion', auth })
}

const serviciosDePrueba: ServicioResponse[] = [
  { id: 1, nombre: 'Barba', descripcion: null, duracionMin: 20, precio: 5000, activo: true },
  { id: 2, nombre: 'Corte', descripcion: null, duracionMin: 45, precio: 8000, activo: true },
  { id: 3, nombre: 'Color', descripcion: null, duracionMin: 90, precio: 20000, activo: false },
]

/** Lunes a sábado de 10 a 20. */
const horariosDePrueba: FranjaHoraria[] = [1, 2, 3, 4, 5, 6].map((diaSemana) => ({
  diaSemana,
  horaInicio: '10:00',
  horaFin: '20:00',
}))

function responderCon(url: string, servicios: ServicioResponse[], horarios = horariosDePrueba) {
  if (url.endsWith('/api/v1/barberia')) return json(200, barberiaDePrueba)
  if (url.includes('/api/v1/servicios')) return json(200, servicios)
  if (url.endsWith('/api/v1/horarios')) return json(200, horarios)
  return json(404)
}

const responderBarberia = (url: string) => responderCon(url, serviciosDePrueba)

describe('ConfiguracionPage (Ajustes)', () => {
  it('carga los datos de la barbería, el link y los accesos', async () => {
    const fetchMock = simularFetch(responderBarberia)
    renderizar()

    expect(await screen.findByText('Barbería Lucas')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Ajustes' })).toBeInTheDocument()
    expect(screen.getByText('11 5555 5555').parentElement).toHaveTextContent('Buenos Aires · 11 5555 5555')
    expect(screen.getByText(`${window.location.host}/barberia-lucas`)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Editar datos y link' })).toHaveAttribute(
      'href',
      '/panel/configuracion/datos',
    )
    expect(screen.getByRole('link', { name: 'Mis servicios y precios' })).toHaveAttribute(
      'href',
      '/panel/servicios',
    )
    expect(screen.getByRole('link', { name: 'Mis horarios' })).toHaveAttribute('href', '/panel/horarios')
    expect(await screen.findByText('Lun a sáb 10–20')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Bloquear días' })).toHaveAttribute(
      'href',
      '/panel/horarios/bloqueos',
    )
    expect(screen.getByRole('link', { name: 'Reglas de reserva' })).toHaveAttribute(
      'href',
      '/panel/configuracion/reglas',
    )
    expect(screen.getByText('Cancelan hasta 24 h antes')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Mis gastos' })).toHaveAttribute('href', '/panel/gastos')
    expect(screen.getByRole('link', { name: 'Categorías de gastos' })).toHaveAttribute(
      'href',
      '/panel/configuracion/categorias-gasto',
    )
    expect(screen.getByRole('link', { name: 'Proveedores' })).toHaveAttribute(
      'href',
      '/panel/configuracion/proveedores',
    )
    expect(screen.getByRole('link', { name: 'Plan BarberYA' })).toHaveAttribute('href', '/panel/plan')
    expect(screen.getByText('2 servicios')).toBeInTheDocument()
    expect(urlsPedidas(fetchMock).sort()).toEqual([
      expect.stringMatching(/\/api\/v1\/barberia$/),
      expect.stringMatching(/\/api\/v1\/horarios$/),
      expect.stringMatching(/\/api\/v1\/servicios\?incluirInactivos=true$/),
    ])
  })

  it('sin franjas, "Mis horarios" dice "Sin horarios"', async () => {
    simularFetch((url) => responderCon(url, serviciosDePrueba, []))
    renderizar()
    expect(await screen.findByText('Sin horarios')).toBeInTheDocument()
  })

  it.each([
    [[serviciosDePrueba[1]], '1 servicio'],
    [[serviciosDePrueba[2]], 'Sin servicios'],
    [[], 'Sin servicios'],
  ])('resume los servicios activos', async (servicios, resumen) => {
    simularFetch((url) => responderCon(url, servicios))
    renderizar()
    expect(await screen.findByText(resumen)).toBeInTheDocument()
  })

  it('copia el link', async () => {
    simularFetch(responderBarberia)
    // setup() instala el clipboard de user-event en jsdom: va antes del spy.
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    renderizar()

    await user.click(await screen.findByRole('button', { name: 'Copiar' }))
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/barberia-lucas`)
    expect(await screen.findByText('Link copiado')).toBeInTheDocument()
  })

  it('comparte con el menú del sistema si existe', async () => {
    simularFetch(responderBarberia)
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: 'Compartir en Instagram o WhatsApp' }))
    expect(share).toHaveBeenCalledWith({
      title: 'Barbería Lucas',
      text: `Reservá tu turno en Barbería Lucas: ${window.location.origin}/barberia-lucas`,
      url: `${window.location.origin}/barberia-lucas`,
    })
  })

  it('sin menú de compartir, ofrece WhatsApp con el mensaje armado', async () => {
    simularFetch(responderBarberia)
    renderizar()

    const link = await screen.findByRole('link', { name: 'Compartir en WhatsApp' })
    const mensaje = `Reservá tu turno en Barbería Lucas: ${window.location.origin}/barberia-lucas`
    expect(link).toHaveAttribute('href', `https://wa.me/?text=${encodeURIComponent(mensaje)}`)
  })

  it('si falla la carga, muestra el error y deja reintentar', async () => {
    let intentos = 0
    simularFetch((url) => {
      if (!url.endsWith('/api/v1/barberia')) return responderBarberia(url)
      intentos += 1
      return intentos === 1 ? problema(500, { detail: 'Se cayó el servidor' }) : json(200, barberiaDePrueba)
    })
    renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Se cayó el servidor')
    await userEvent.click(screen.getByRole('button', { name: 'Probá de nuevo' }))
    expect(await screen.findByText('Barbería Lucas')).toBeInTheDocument()
  })

  it('cierra la sesión y vuelve al inicio', async () => {
    simularFetch(responderBarberia)
    const auth = { ...authDuenio(), logout: vi.fn().mockResolvedValue(undefined) }
    renderizar(auth)

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(auth.logout).toHaveBeenCalledOnce()
    expect(await rutaActual()).toBe('/')
  })
})

describe('ConfiguracionPage: Apariencia', () => {
  const opciones = () => within(screen.getByRole('group', { name: 'Tema' }))
  const elegidas = () =>
    opciones()
      .getAllByRole('button', { pressed: true })
      .map((b) => b.textContent)

  it('por defecto sigue al celular', async () => {
    simularFetch(responderBarberia)
    renderizar()
    await screen.findByText('Barbería Lucas')

    expect(screen.getByRole('heading', { name: 'Apariencia' })).toBeInTheDocument()
    expect(
      opciones()
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Oscuro', 'Claro', 'Automático'])
    expect(elegidas()).toEqual(['Automático'])
    expect(document.documentElement).not.toHaveAttribute('data-tema')
  })

  it('elegir una opción la aplica en el momento; "Automático" vuelve a seguir al sistema', async () => {
    simularFetch(responderBarberia)
    renderizar()

    await userEvent.click(opciones().getByRole('button', { name: 'Claro' }))
    expect(document.documentElement).toHaveAttribute('data-tema', 'claro')
    expect(elegidas()).toEqual(['Claro'])

    await userEvent.click(opciones().getByRole('button', { name: 'Oscuro' }))
    expect(document.documentElement).toHaveAttribute('data-tema', 'oscuro')
    expect(elegidas()).toEqual(['Oscuro'])

    await userEvent.click(opciones().getByRole('button', { name: 'Automático' }))
    expect(document.documentElement).not.toHaveAttribute('data-tema')
    expect(elegidas()).toEqual(['Automático'])
  })

  it('al volver a entrar sigue elegida la guardada', async () => {
    simularFetch(responderBarberia)
    renderizar()
    await userEvent.click(opciones().getByRole('button', { name: 'Claro' }))

    cleanup()
    renderizar()
    expect(elegidas()).toEqual(['Claro'])
  })
})

describe('ConfiguracionPage: Agregar a inicio', () => {
  afterEach(limpiarDispositivo)

  it.each([
    ['celular', UA.iphone, /Tocá Compartir/],
    ['compu', UA.windows, /desde el celular/],
  ])('en %s abre la guía', async (_nombre, ua, texto) => {
    simularDispositivo(ua)
    simularFetch(responderBarberia)
    renderizar()
    await userEvent.click(screen.getByRole('button', { name: 'Agregar a inicio' }))
    expect(screen.getByRole('dialog', { name: 'Agregar a inicio' })).toHaveTextContent(texto)
  })

  it('abierta desde el ícono no está', () => {
    simularDispositivo(UA.iphone, { standalone: true })
    simularFetch(responderBarberia)
    renderizar()
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Agregar a inicio' })).not.toBeInTheDocument()
  })
})
