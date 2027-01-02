import { useQueryClient } from '@tanstack/react-query'
import { act, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SuscripcionResponse } from '../../api/types'
import {
  authDuenio,
  authFalso,
  barberiaDePrueba,
  json,
  problema,
  renderConRutas,
  simularFetch,
  urlsPedidas,
  usuarioDePrueba,
} from '../../test/renderConRutas'
import { simularVentana } from '../../test/ventana'
import { CLAVES } from './consultas'
import { suscripcionDePrueba } from './estadisticasDePrueba'
import { MenuLateral } from './MenuLateral'

afterEach(() => vi.unstubAllGlobals())

type Cache = { barberia?: boolean; suscripcion?: SuscripcionResponse }

/** El menú, con lo que otra pantalla ya dejó en la caché. */
function MenuConCache({ barberia, suscripcion }: Cache) {
  const queryClient = useQueryClient()
  if (barberia) queryClient.setQueryData(CLAVES.barberia, barberiaDePrueba)
  if (suscripcion) queryClient.setQueryData(CLAVES.suscripcion, suscripcion)
  return <MenuLateral />
}

const renderizar = (ruta = '/panel', cache: Cache = {}, auth = authDuenio()) =>
  renderConRutas(<MenuConCache {...cache} />, { ruta, auth })

const simular = () => simularFetch(() => json(200, barberiaDePrueba))
const menu = () => within(screen.getByRole('navigation', { name: 'Menú del panel' }))

describe('MenuLateral', () => {
  it('tiene el logo y todas las secciones, en orden', () => {
    simular()
    renderizar()
    expect(menu().getByRole('link', { name: 'Barber YA, ir a Inicio' })).toHaveAttribute('href', '/panel')
    expect(
      menu()
        .getAllByRole('link')
        .slice(1)
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['Inicio', '/panel'],
      ['Agenda', '/panel/agenda'],
      ['Clientes', '/panel/clientes'],
      ['Estadísticas', '/panel/estadisticas'],
      ['Gastos', '/panel/gastos'],
      ['Proveedores', '/panel/configuracion/proveedores'],
      ['Servicios y precios', '/panel/servicios'],
      ['Horarios', '/panel/horarios'],
      ['Plan y pagos', '/panel/plan'],
      ['Subir historia con turnos', '/panel/historia'],
      ['Ajustes', '/panel/configuracion'],
    ])
    expect(menu().getByRole('heading', { name: 'Mi negocio' })).toBeInTheDocument()
  })

  it.each([
    ['/panel', 'Inicio'],
    ['/panel/clientes/21', 'Clientes'],
    ['/panel/configuracion/reglas', 'Ajustes'],
    ['/panel/configuracion/proveedores/3', 'Proveedores'],
  ])('en %s el único activo es %s, en dorado', (ruta, activo) => {
    simular()
    renderizar(ruta)
    const links = menu().getAllByRole('link')
    expect(links.filter((l) => l.getAttribute('aria-current') === 'page').map((l) => l.textContent)).toEqual([
      activo,
    ])
    expect(links.filter((l) => l.classList.contains('text-oro-texto')).map((l) => l.textContent)).toEqual([
      activo,
    ])
  })

  it('muestra el nombre del barbero; si no lo cargó, su mail', () => {
    simular()
    renderizar('/panel', {}, authFalso({ usuario: { ...usuarioDePrueba, nombre: null }, autenticado: true }))
    expect(menu().getByText('lucas@example.com')).toBeInTheDocument()
  })
})

describe('MenuLateral: nombre de la barbería', () => {
  it('en el celular no la pide', () => {
    const fetchMock = simular()
    renderizar('/panel/servicios')
    expect(menu().queryByText('Barbería Lucas')).not.toBeInTheDocument()
    expect(urlsPedidas(fetchMock)).toEqual([])
  })

  it('en el celular, si otra pantalla ya la cargó, la lee de la caché', () => {
    const fetchMock = simular()
    renderizar('/panel/servicios', { barberia: true })
    expect(menu().getByText('Barbería Lucas')).toBeInTheDocument()
    expect(urlsPedidas(fetchMock)).toEqual([])
  })

  it('en compu la pide', async () => {
    simularVentana(true)
    const fetchMock = simular()
    renderizar('/panel/servicios')
    expect(await menu().findByText('Barbería Lucas')).toBeInTheDocument()
    expect(urlsPedidas(fetchMock)).toEqual([expect.stringMatching(/\/api\/v1\/barberia$/)])
  })

  it('al agrandar la ventana la pide recién ahí', async () => {
    const ventana = simularVentana(false)
    const fetchMock = simular()
    renderizar('/panel/servicios')
    expect(urlsPedidas(fetchMock)).toEqual([])
    act(() => ventana.cambiar(true))
    expect(await menu().findByText('Barbería Lucas')).toBeInTheDocument()
    expect(urlsPedidas(fetchMock)).toHaveLength(1)
  })

  it.each(['/panel/plan', '/panel/plan/elegir'])(
    'en %s, con la suscripción vencida o sin saberla, no la pide: el 402 no dejaría elegir plan',
    async (ruta) => {
      simularVentana(true)
      const fetchMock = simularFetch(() => problema(402, { codigo: 'SUSCRIPCION_VENCIDA' }))
      renderizar(ruta, { suscripcion: suscripcionDePrueba({ estado: 'VENCIDA' }) })
      renderizar(ruta)
      await act(() => Promise.resolve())
      expect(urlsPedidas(fetchMock)).toEqual([])
    },
  )

  it('en Elegir plan, con la suscripción vigente, la pide', async () => {
    simularVentana(true)
    const fetchMock = simular()
    renderizar('/panel/plan/elegir', { suscripcion: suscripcionDePrueba({ estado: 'ACTIVA' }) })
    await waitFor(() => expect(urlsPedidas(fetchMock)).toHaveLength(1))
    expect(await menu().findByText('Barbería Lucas')).toBeInTheDocument()
  })
})
