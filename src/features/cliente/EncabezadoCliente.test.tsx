import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Rol } from '../../api/types'
import { authDuenio, authFalso, renderConRutas, usuarioDePrueba } from '../../test/renderConRutas'
import { EncabezadoCliente } from './EncabezadoCliente'

const conSesion = (rol: Rol | null = null) =>
  authFalso({ usuario: { ...usuarioDePrueba, rol }, rol, autenticado: true, perfilCompleto: true })

const renderizar = (ruta: string, auth = authFalso()) => renderConRutas(<EncabezadoCliente />, { ruta, auth })

const logo = () => screen.getByRole('link', { name: 'Barber YA, ir al inicio' })

/** Los links de la derecha: [nombre, destino]. */
const links = () =>
  within(screen.getByRole('navigation', { name: 'Tu cuenta' }))
    .queryAllByRole('link')
    .map((l) => [l.getAttribute('aria-label') ?? l.textContent, l.getAttribute('href')])

const MIS_TURNOS = ['Mis turnos', '/mis-turnos']
const MI_CUENTA = ['Mi cuenta', '/mi-cuenta']
const PANEL = ['Panel', '/panel']

describe('EncabezadoCliente: según la sesión y el rol', () => {
  it('sin sesión: el logo va al inicio e "Ingresar" a /entrar', () => {
    renderizar('/')
    expect(logo()).toHaveAttribute('href', '/')
    expect(links()).toEqual([['Ingresar', '/entrar']])
  })

  it('mientras se recupera la sesión no muestra links', () => {
    renderizar('/', authFalso({ cargando: true }))
    expect(logo()).toHaveAttribute('href', '/')
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it.each([null, 'BARBERO'] as const)('con sesión y rol %s: a sus turnos y a su cuenta', (rol) => {
    renderizar('/don-ramon', conSesion(rol))
    expect(logo()).toHaveAttribute('href', '/mis-turnos')
    expect(links()).toEqual([MIS_TURNOS, MI_CUENTA])
  })

  it('DUENO: el logo va al panel y suma "Panel"', () => {
    renderizar('/don-ramon', authDuenio())
    expect(logo()).toHaveAttribute('href', '/panel')
    expect(links()).toEqual([PANEL, MIS_TURNOS, MI_CUENTA])
  })

  it('el avatar tiene las iniciales de nombre y apellido', () => {
    renderizar('/', authFalso({ usuario: { ...usuarioDePrueba, apellido: 'Gómez' }, autenticado: true }))
    expect(screen.getByRole('link', { name: 'Mi cuenta' })).toHaveTextContent('LG')
  })
})

describe('EncabezadoCliente: según la ruta', () => {
  it.each(['/mis-turnos', '/mis-turnos/'])('en %s no muestra "Mis turnos"', (ruta) => {
    renderizar(ruta, authDuenio())
    expect(links()).toEqual([PANEL, MI_CUENTA])
  })

  it.each(['/entrar', '/ingresar', '/registro', '/recuperar', '/restablecer', '/completar-perfil'])(
    'en %s, sin sesión, no muestra "Ingresar"',
    (ruta) => {
      renderizar(ruta)
      expect(links()).toEqual([])
    },
  )

  it('en /completar-perfil no muestra "Mis turnos" ni el avatar, que volverían ahí mismo', () => {
    renderizar('/completar-perfil?volver=/mis-turnos', conSesion())
    expect(links()).toEqual([])
  })

  it('en /completar-perfil el DUENO conserva "Panel"', () => {
    renderizar('/completar-perfil', authDuenio())
    expect(links()).toEqual([PANEL])
  })

  it.each([
    '/don-ramon',
    // Un slug parecido a una pantalla de acceso sigue siendo una barbería.
    '/ingresar-corte',
    '/don-ramon/reservar',
    '/don-ramon/reservar?servicio=3&dia=2026-12-11&hora=17%3A00',
  ])('en %s "Ingresar" vuelve al mismo lugar, con lo elegido', (ruta) => {
    renderizar(ruta)
    const [[nombre, href]] = links()
    const destino = new URL(href ?? '', 'http://x')
    expect(nombre).toBe('Ingresar')
    expect(destino.pathname).toBe('/ingresar')
    expect(destino.searchParams.get('volver')).toBe(ruta)
  })

  it.each(['/precios', '/don-ramon/turno/55', '/don-ramon/otra-cosa'])(
    'en %s "Ingresar" va a /entrar',
    (ruta) => {
      renderizar(ruta)
      expect(links()).toEqual([['Ingresar', '/entrar']])
    },
  )
})
