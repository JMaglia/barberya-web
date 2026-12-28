import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { authDuenio, renderConRutas } from '../test/renderConRutas'
import { RaizLayout } from './RaizLayout'

describe('RaizLayout', () => {
  it.each([
    '/',
    '/mi-cuenta',
    '/mis-turnos',
    '/mis-turnos-de-lucas',
    '/panel-de-lucas',
    '/panel/crear-barberia',
  ])('en %s muestra el encabezado del cliente', (ruta) => {
    renderConRutas(<RaizLayout />, { ruta, auth: authDuenio() })
    expect(screen.getByRole('link', { name: 'Barber YA, ir al inicio' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Panel' })).toHaveAttribute('href', '/panel')
  })

  it.each(['/panel', '/panel/agenda', '/panel/clientes/21', '/panel/barberia-creada'])(
    'en %s no: tiene su propio encabezado',
    (ruta) => {
      renderConRutas(<RaizLayout />, { ruta, auth: authDuenio() })
      expect(screen.queryByRole('banner')).not.toBeInTheDocument()
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    },
  )
})
