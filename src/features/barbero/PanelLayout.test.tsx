import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { authDuenio, authFalso, renderConRutas, usuarioDePrueba } from '../../test/renderConRutas'
import { PanelLayout } from './PanelLayout'

const renderizar = (ruta: string, auth = authDuenio()) => renderConRutas(<PanelLayout />, { ruta, auth })

const barra = () => within(screen.getByRole('navigation', { name: 'Secciones del panel' }))

describe('PanelLayout: encabezado', () => {
  it('muestra el logo (a Inicio), el botón del menú y las iniciales del barbero (a Ajustes), sin campanita', () => {
    renderizar(
      '/panel',
      authFalso({ usuario: { ...usuarioDePrueba, nombre: 'Lucas', apellido: 'Gómez' }, autenticado: true }),
    )

    const encabezado = within(screen.getByRole('banner'))
    expect(encabezado.getByText('YA')).toHaveClass('text-oro-texto')
    expect(encabezado.getByText('Barbero')).toBeInTheDocument()
    expect(encabezado.getByRole('link', { name: 'Barber YA, ir a Inicio' })).toHaveAttribute('href', '/panel')
    expect(encabezado.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Menú'])
    const avatar = encabezado.getByRole('link', { name: 'Ir a Ajustes' })
    expect(avatar).toHaveAttribute('href', '/panel/configuracion')
    expect(within(avatar).getByRole('img', { name: 'Lucas Gómez' })).toHaveTextContent('LG')
  })

  it('sin nombre cargado usa el mail', () => {
    renderizar('/panel', authFalso({ usuario: { ...usuarioDePrueba, nombre: null }, autenticado: true }))
    expect(screen.getByRole('img', { name: 'lucas@example.com' })).toHaveTextContent('L')
  })
})

describe('PanelLayout: barra de abajo', () => {
  it('tiene las cinco secciones, sin Gastos ni Plan', () => {
    renderizar('/panel')
    expect(
      barra()
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['Inicio', '/panel'],
      ['Agenda', '/panel/agenda'],
      ['Clientes', '/panel/clientes'],
      ['Estadísticas', '/panel/estadisticas'],
      ['Ajustes', '/panel/configuracion'],
    ])
  })

  it.each([
    ['/panel', 'Inicio'],
    ['/panel/agenda?dia=2026-12-11', 'Agenda'],
    ['/panel/clientes', 'Clientes'],
    ['/panel/estadisticas', 'Estadísticas'],
    ['/panel/configuracion', 'Ajustes'],
  ])('en %s el único activo es %s, en dorado', (ruta, activo) => {
    renderizar(ruta)
    const links = barra().getAllByRole('link')
    expect(links.filter((l) => l.getAttribute('aria-current') === 'page').map((l) => l.textContent)).toEqual([
      activo,
    ])
    expect(links.filter((l) => l.classList.contains('text-oro-texto')).map((l) => l.textContent)).toEqual([
      activo,
    ])
  })

  it.each([
    '/panel/agenda/nuevo',
    '/panel/agenda/sin-turno',
    '/panel/clientes/21',
    '/panel/gastos',
    '/panel/plan',
    '/panel/configuracion/datos',
  ])('en la pantalla interna %s no hay barra ni encabezado con logo', (ruta) => {
    renderizar(ruta)
    // El menú lateral de compu está siempre: se oculta con clases.
    expect(screen.queryByRole('navigation', { name: 'Secciones del panel' })).not.toBeInTheDocument()
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
  })
})
