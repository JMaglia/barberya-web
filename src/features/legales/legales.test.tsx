import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import textos from '../../../docs/legales/textos-legales.md?raw'
import landing from '../../../public/landing/index.html?raw'
import { AuthContext } from '../../auth/AuthContext'
import { ToastProvider } from '../../components/ui'
import { rutas } from '../../routes/router'
import { authFalso } from '../../test/renderConRutas'
import { aBloques } from './textosLegales'

/** Abre la ruta con el router real de la app, sin sesión. */
function abrir(ruta: string) {
  const router = createMemoryRouter(rutas, { initialEntries: [ruta] })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastProvider>
        <AuthContext.Provider value={authFalso()}>
          <RouterProvider router={router} />
        </AuthContext.Provider>
      </ToastProvider>
    </QueryClientProvider>,
  )
  return router
}

const titulo = (level: number, name: string) =>
  screen.findByRole('heading', { level, name }, { timeout: 5000 })

function esperarPaginaLegal() {
  expect(screen.getByText('Última actualización: 30 de diciembre de 2026')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
  // Sin marcas de markdown ni renglones de tabla a la vista.
  expect(screen.getByRole('article').textContent).not.toMatch(/\*\*|\||##|---/)
}

describe('páginas legales, sin sesión', () => {
  it('/terminos muestra las dos partes y el índice salta a cada una', async () => {
    const router = abrir('/terminos')
    await titulo(1, 'Términos y condiciones')
    expect(router.state.location.pathname).toBe('/terminos')
    esperarPaginaLegal()

    const indice = within(screen.getByRole('navigation', { name: 'Índice' }))
    for (const [nombre, id] of [
      ['Términos y condiciones para barberos', 'barberos'],
      ['Términos para clientes que reservan turnos', 'clientes'],
    ]) {
      const parte = document.getElementById(id)!
      expect(within(parte).getByRole('heading', { level: 2, name: nombre })).toBeInTheDocument()
      expect(indice.getByRole('link', { name: nombre })).toHaveAttribute('href', `#${id}`)
    }
    expect(screen.getByRole('cell', { name: '$24.000' })).toBeInTheDocument()
    expect(
      screen.getByText(/hasta 24 horas antes, salvo que la barbería haya fijado otro plazo/),
    ).toBeVisible()
  })

  it('/privacidad muestra la política con sus tablas', async () => {
    const router = abrir('/privacidad')
    await titulo(1, 'Política de privacidad')
    expect(router.state.location.pathname).toBe('/privacidad')
    esperarPaginaLegal()
    expect(screen.getAllByRole('table')).toHaveLength(2)
    expect(screen.getByRole('heading', { level: 2, name: 'Tus derechos' })).toBeInTheDocument()
  })

  it('el archivo publicado no tiene notas internas ni datos sin completar', () => {
    expect(textos).not.toMatch(/PROVISORI|abogado|implementación|\[[^\]]*\]|<[^>]*>/i)
  })

  it('una lista cortada por una tabla sigue con su número', () => {
    expect(
      aBloques(['1. Uno', '2. Dos', '', '| A | B |', '| --- | --- |', '| x | y |', '', '3. Tres']),
    ).toEqual([
      { tipo: 'numerada', desde: 1, items: ['Uno', 'Dos'] },
      { tipo: 'tabla', encabezado: ['A', 'B'], filas: [['x', 'y']] },
      { tipo: 'numerada', desde: 3, items: ['Tres'] },
    ])
  })
})

describe('links a los textos legales', () => {
  it.each([
    ['el alta', '/registro', 'Creá tu cuenta'],
    ['el ingreso del cliente', '/ingresar', 'Ingresá para sacar turno'],
  ])('en %s, sin casilla', async (_, ruta, nombre) => {
    abrir(ruta)
    await titulo(1, nombre)
    const terminos = screen.getByRole('link', { name: 'Términos' })
    expect(terminos).toHaveAttribute('href', '/terminos')
    expect(screen.getByRole('link', { name: 'Política de privacidad' })).toHaveAttribute(
      'href',
      '/privacidad',
    )
    expect(terminos.closest('p')).toHaveTextContent(
      'Al continuar aceptás los Términos y la Política de privacidad',
    )
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })

  it('en el pie de la landing', () => {
    const pie = new DOMParser().parseFromString(landing, 'text/html').querySelector('footer')!
    const links = [...pie.querySelectorAll('a')].map((a) => [a.textContent, a.getAttribute('href')])
    expect(links).toContainEqual(['Términos y condiciones', '/terminos'])
    expect(links).toContainEqual(['Política de privacidad', '/privacidad'])
  })
})
