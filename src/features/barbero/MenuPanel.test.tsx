import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SuscripcionResponse } from '../../api/types'
import {
  authDuenio,
  barberiaDePrueba,
  json,
  renderConRutas,
  rutaActual,
  simularFetch,
  urlsPedidas,
} from '../../test/renderConRutas'
import { simularVentana } from '../../test/ventana'
import { serviciosDePrueba } from './agendaDePrueba'
import { suscripcionDePrueba } from './estadisticasDePrueba'
import { PanelLayout } from './PanelLayout'

afterEach(() => {
  vi.unstubAllGlobals()
  // navigator.share no existe en jsdom: algunos tests lo definen.
  Reflect.deleteProperty(navigator, 'share')
})

function simular(suscripcion: Partial<SuscripcionResponse> | null = {}) {
  return simularFetch((url) => {
    if (url.endsWith('/api/v1/barberia')) return json(200, barberiaDePrueba)
    if (url.includes('/api/v1/servicios')) return json(200, serviciosDePrueba)
    if (url.endsWith('/api/v1/suscripcion') && suscripcion) return json(200, suscripcionDePrueba(suscripcion))
    return json(404)
  })
}

const renderizar = (auth = authDuenio()) => renderConRutas(<PanelLayout />, { ruta: '/panel', auth })
const rayas = () => screen.getByRole('button', { name: 'Menú' })
const avatar = () => screen.getByRole('link', { name: 'Ir a Ajustes' })
const cerrado = () => expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

/** Abre el menú y espera a que cargue la barbería. */
async function abrir() {
  await userEvent.click(rayas())
  const menu = within(screen.getByRole('dialog', { name: 'Menú' }))
  await menu.findByText('Barbería Lucas')
  return menu
}

describe('MenuPanel: abrir y cerrar', () => {
  it('cerrado no pide nada a la API; las rayitas lo abren', async () => {
    const fetchMock = simular()
    renderizar()
    cerrado()
    expect(urlsPedidas(fetchMock)).toEqual([])
    expect(rayas()).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(rayas())
    expect(screen.getByRole('dialog', { name: 'Menú' })).toHaveAttribute('aria-modal', 'true')
    expect(rayas()).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    cerrado()
  })

  it('el avatar va a Ajustes, sin abrir el menú', async () => {
    const fetchMock = simular()
    renderizar()
    await userEvent.click(avatar())
    expect(await rutaActual()).toBe('/panel/configuracion')
    cerrado()
    expect(urlsPedidas(fetchMock)).toEqual([])
  })

  it.each([
    ['la X', () => userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))],
    ['Escape', () => userEvent.keyboard('{Escape}')],
    // El click en el fondo oscurecido le llega al propio <dialog>.
    ['un toque afuera', () => userEvent.click(screen.getByRole('dialog'))],
  ])('se cierra con %s y el foco vuelve al botón que lo abrió', async (_, cerrar) => {
    simular()
    renderizar()
    await userEvent.click(rayas())
    // jsdom no mueve el foco al abrir el <dialog>.
    screen.getByRole('button', { name: 'Cerrar' }).focus()

    await cerrar()
    cerrado()
    expect(rayas()).toHaveFocus()
  })

  it('un toque adentro no lo cierra', async () => {
    simular()
    renderizar()
    const menu = await abrir()
    await userEvent.click(menu.getByText('Barbería Lucas'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('se cierra al navegar, aunque la pantalla también tenga encabezado', async () => {
    simular()
    const { router } = renderizar()
    await abrir()
    await act(() => router.navigate('/panel?x=1'))
    cerrado()

    await abrir()
    await userEvent.click(screen.getByRole('dialog').querySelector('a[href="/panel"]')!)
    cerrado()
  })

  it('al agrandar la ventana a compu se cierra, libera el scroll y no vuelve a abrirse al achicarla', async () => {
    const ventana = simularVentana(false)
    simular()
    renderizar()
    await abrir()
    expect(document.documentElement.style.overflow).toBe('hidden')

    act(() => ventana.cambiar(true))
    cerrado()
    expect(document.documentElement.style.overflow).toBe('')

    act(() => ventana.cambiar(false))
    cerrado()
  })

  it('un link del menú lleva a su pantalla', async () => {
    simular()
    renderizar()
    const menu = await abrir()
    await userEvent.click(menu.getByRole('link', { name: 'Proveedores' }))
    expect(await rutaActual()).toBe('/panel/configuracion/proveedores')
  })
})

describe('MenuPanel: contenido', () => {
  it('perfil, plan y los links de "Mi negocio", con la cantidad de servicios activos', async () => {
    simular({ diasRestantes: 13 })
    renderizar()
    const menu = await abrir()

    expect(menu.getByRole('img', { name: 'Lucas' })).toHaveTextContent('L')
    expect(
      await menu.findByRole('link', { name: 'Prueba gratis · plan Pro, Quedan 13 días' }),
    ).toHaveAttribute('href', '/panel/plan')

    const negocio = within(menu.getByRole('navigation', { name: 'Mi negocio' }))
    expect(
      negocio.getAllByRole('link').map((l) => [l.getAttribute('aria-label'), l.getAttribute('href')]),
    ).toEqual([
      ['Gastos', '/panel/gastos'],
      ['Proveedores', '/panel/configuracion/proveedores'],
      ['Servicios y precios', '/panel/servicios'],
      ['Horarios y días bloqueados', '/panel/horarios'],
      ['Plan y pagos', '/panel/plan'],
    ])
    expect(await negocio.findByText('2 servicios')).toBeInTheDocument()
  })

  it('si no se puede cargar el plan, igual lleva a su pantalla', async () => {
    simular(null)
    renderizar()
    const menu = await abrir()
    expect(menu.getByRole('link', { name: 'Ver tu plan' })).toHaveAttribute('href', '/panel/plan')
  })

  it('cierra la sesión y vuelve al inicio', async () => {
    simular()
    const auth = { ...authDuenio(), logout: vi.fn().mockResolvedValue(undefined) }
    renderizar(auth)
    const menu = await abrir()
    await userEvent.click(menu.getByRole('button', { name: 'Cerrar sesión' }))
    expect(auth.logout).toHaveBeenCalledOnce()
    expect(await rutaActual()).toBe('/')
  })
})

describe('MenuPanel: link de reservas', () => {
  const link = `${window.location.origin}/barberia-lucas`

  it('muestra la URL real, la copia y lo avisa en el menú', async () => {
    // setup() instala el clipboard de user-event en jsdom: va antes del spy.
    const user = userEvent.setup()
    simular()
    renderizar()
    const menu = await abrir()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()

    expect(menu.getByText(`${window.location.host}/barberia-lucas`)).toBeInTheDocument()
    await user.click(menu.getByRole('button', { name: 'Copiar' }))
    expect(writeText).toHaveBeenCalledWith(link)
    expect(await menu.findByRole('button', { name: 'Copiado' })).toBeInTheDocument()
    expect(menu.getByText('Link copiado')).toBeInTheDocument()
  })

  it('si no se puede copiar, lo dice', async () => {
    // setup() instala el clipboard de user-event en jsdom: va antes del spy.
    const user = userEvent.setup()
    simular()
    renderizar()
    const menu = await abrir()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('no'))
    await user.click(menu.getByRole('button', { name: 'Copiar' }))
    expect(await menu.findByText(/^No pudimos copiarlo/)).toBeInTheDocument()
  })

  it('Compartir usa el menú del teléfono si existe', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    simular()
    renderizar()
    const menu = await abrir()
    // fireEvent: alcanza con el click y no reinstala el clipboard de user-event.
    fireEvent.click(menu.getByRole('button', { name: 'Compartir' }))
    await waitFor(() =>
      expect(share).toHaveBeenCalledWith({
        title: 'Barbería Lucas',
        text: `Reservá tu turno en Barbería Lucas: ${link}`,
        url: link,
      }),
    )
  })

  it('sin Web Share, Compartir copia el link', async () => {
    // setup() instala el clipboard de user-event en jsdom: va antes del spy.
    const user = userEvent.setup()
    simular()
    renderizar()
    const menu = await abrir()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    await user.click(menu.getByRole('button', { name: 'Compartir' }))
    expect(writeText).toHaveBeenCalledWith(link)
    expect(await menu.findByRole('button', { name: 'Copiado' })).toBeInTheDocument()
  })
})
