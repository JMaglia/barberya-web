import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { vigilarActualizaciones } from '../lib/actualizacion'
import { recargarPagina } from '../lib/recargarPagina'
import { ErrorDeRuta } from './ErrorDeRuta'
import { rutas } from './router'

vi.mock('../lib/recargarPagina', () => ({ recargarPagina: vi.fn() }))

const recargar = vi.mocked(recargarPagina)
let dejarDeVigilar: () => void

/** Abre una ruta lazy que falla. Con `deChunk`, como lo hace Vite: avisa con vite:preloadError y tira el error. */
function abrirRutaRota(deChunk: boolean) {
  const lazy = () => {
    const error = new TypeError('Failed to fetch dynamically imported module')
    if (deChunk) window.dispatchEvent(Object.assign(new Event('vite:preloadError'), { payload: error }))
    return Promise.reject(error)
  }
  const router = createMemoryRouter(
    [{ errorElement: <ErrorDeRuta />, children: [{ path: 'entrar', lazy }] }],
    {
      initialEntries: ['/entrar'],
    },
  )
  return render(<RouterProvider router={router} />)
}

beforeEach(() => {
  sessionStorage.clear()
  recargar.mockClear()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  dejarDeVigilar = vigilarActualizaciones()
})

afterEach(() => {
  dejarDeVigilar()
  vi.unstubAllGlobals()
})

describe('ErrorDeRuta', () => {
  it('si falla un chunk recarga una vez, y si vuelve a fallar muestra el aviso', async () => {
    const { unmount } = abrirRutaRota(true)
    await vi.waitFor(() => expect(recargar).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    unmount()

    // La página ya recargada.
    abrirRutaRota(true)
    expect(
      await screen.findByRole('heading', { name: 'Hay una versión nueva de BarberYA' }),
    ).toBeInTheDocument()
    expect(recargar).toHaveBeenCalledTimes(1)

    await userEvent.click(screen.getByRole('button', { name: 'Recargar' }))
    expect(recargar).toHaveBeenCalledTimes(2)
  })

  it('sin conexión no recarga ni dice que hay una versión nueva', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    abrirRutaRota(true)
    expect(await screen.findByRole('heading', { name: 'No pudimos cargar la pantalla' })).toBeInTheDocument()
    expect(recargar).not.toHaveBeenCalled()
  })

  it('con cualquier otro error muestra la pantalla amable, sin recargar', async () => {
    abrirRutaRota(false)
    expect(await screen.findByRole('heading', { name: 'Algo salió mal' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Recargar' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/')
    expect(screen.queryByText(/Unexpected Application Error/)).not.toBeInTheDocument()
    expect(recargar).not.toHaveBeenCalled()
  })

  it('es el errorElement de la raíz del router', () => {
    expect(rutas).toHaveLength(1)
    expect(rutas[0].errorElement).toEqual(<ErrorDeRuta />)
  })
})
