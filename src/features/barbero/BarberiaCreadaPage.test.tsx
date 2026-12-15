import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { authFalso, renderConRutas, rutaActual, usuarioDePrueba } from '../../test/renderConRutas'
import { BarberiaCreadaPage } from './BarberiaCreadaPage'

const auth = authFalso({ usuario: { ...usuarioDePrueba, rol: 'DUENO', barberiaId: 9 }, autenticado: true })

function renderizar(state: unknown = { slug: 'barberia-lucas' }) {
  return renderConRutas(<BarberiaCreadaPage />, { ruta: '/panel/barberia-creada', state, auth })
}

describe('BarberiaCreadaPage', () => {
  it('muestra el link y lo copia', async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    renderizar()

    expect(screen.getByRole('heading', { name: '¡Tu barbería está creada!' })).toBeInTheDocument()
    expect(screen.getByText(`${window.location.host}/barberia-lucas`)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Copiar' }))
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/barberia-lucas`)
    expect(await screen.findByText('Link copiado')).toBeInTheDocument()
  })

  it('avisa que arrancó la prueba de 14 días', () => {
    renderizar()
    expect(screen.getByText(/^Ya arrancó tu prueba gratis de 14 días\./)).toBeInTheDocument()
  })

  it('los tres pasos y "Lo hago después" llevan a su pantalla', () => {
    renderizar()
    expect(screen.getByRole('link', { name: /Cargá tus servicios/ })).toHaveAttribute(
      'href',
      '/panel/servicios',
    )
    expect(screen.getByRole('link', { name: /Elegí tus horarios/ })).toHaveAttribute(
      'href',
      '/panel/horarios',
    )
    expect(screen.getByRole('link', { name: /Compartí tu link/ })).toHaveAttribute('href', '/panel/compartir')
    expect(screen.getByRole('link', { name: 'Cargar mi primer servicio' })).toHaveAttribute(
      'href',
      '/panel/servicios',
    )
    expect(screen.getByRole('link', { name: 'Lo hago después' })).toHaveAttribute('href', '/panel')
  })

  it('sin el slug del alta, va al panel', async () => {
    renderizar(null)
    expect(await rutaActual()).toBe('/panel')
  })
})
