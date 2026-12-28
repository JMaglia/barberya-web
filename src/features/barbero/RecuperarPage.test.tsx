import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { json, problema, renderConRutas, simularFetch } from '../../test/renderConRutas'
import { MENSAJE_RECUPERAR_ENVIADO, RecuperarPage } from './RecuperarPage'

afterEach(() => vi.unstubAllGlobals())

describe('RecuperarPage', () => {
  it('valida el mail', async () => {
    const fetchMock = simularFetch(() => json(404))
    renderConRutas(<RecuperarPage />, { ruta: '/recuperar' })
    await userEvent.click(screen.getByRole('button', { name: 'Mandame el link' }))
    expect(await screen.findByText('Ingresá tu mail')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Mail'), 'lucas@')
    await userEvent.click(screen.getByRole('button', { name: 'Mandame el link' }))
    expect(await screen.findByText('El mail no es válido')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('con el 200 muestra siempre el mismo mensaje', async () => {
    const fetchMock = simularFetch(() =>
      json(200, {
        mensaje: 'Si el mail está registrado, te enviamos un link para restablecer la contraseña',
      }),
    )
    renderConRutas(<RecuperarPage />, { ruta: '/recuperar' })
    await userEvent.type(screen.getByLabelText('Mail'), 'lucas@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Mandame el link' }))
    expect(await screen.findByText(MENSAJE_RECUPERAR_ENVIADO)).toBeInTheDocument()
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/api\/v1\/auth\/recuperar$/)
    expect(screen.getByRole('link', { name: 'Volver a ingresar' })).toHaveAttribute(
      'href',
      '/entrar?con=mail',
    )
  })

  it('429: muestra el detalle y deshabilita el botón', async () => {
    simularFetch(() =>
      problema(
        429,
        {
          detail: 'Hiciste demasiados intentos. Probá de nuevo en 42 minuto(s).',
          codigo: 'DEMASIADOS_INTENTOS',
        },
        { 'Retry-After': '2520' },
      ),
    )
    renderConRutas(<RecuperarPage />, { ruta: '/recuperar' })
    await userEvent.type(screen.getByLabelText('Mail'), 'lucas@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Mandame el link' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Hiciste demasiados intentos')
    expect(screen.getByRole('button', { name: 'Probá de nuevo en 42:00' })).toBeDisabled()
  })
})
