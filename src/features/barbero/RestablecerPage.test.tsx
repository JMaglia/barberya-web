import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { json, problema, renderConRutas, rutaActual, simularFetch } from '../../test/renderConRutas'
import { MENSAJE_LINK_INVALIDO, RestablecerPage } from './RestablecerPage'

afterEach(() => vi.unstubAllGlobals())

async function completar(nueva: string, repetir = nueva) {
  await userEvent.type(screen.getByLabelText('Nueva contraseña'), nueva)
  await userEvent.type(screen.getByLabelText('Repetila'), repetir)
  await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }))
}

describe('RestablecerPage', () => {
  it('sin token ofrece pedir otro link', () => {
    renderConRutas(<RestablecerPage />, { ruta: '/restablecer' })
    expect(screen.getByRole('heading', { name: 'Link incompleto' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pedí un link nuevo' })).toHaveAttribute('href', '/recuperar')
  })

  it('valida el largo y que coincidan', async () => {
    const fetchMock = simularFetch(() => json(404))
    renderConRutas(<RestablecerPage />, { ruta: '/restablecer?token=abc', path: '/restablecer' })
    await completar('corta')
    expect(
      await screen.findByText('La contraseña tiene que tener entre 8 y 72 caracteres'),
    ).toBeInTheDocument()

    await userEvent.clear(screen.getByLabelText('Nueva contraseña'))
    await userEvent.clear(screen.getByLabelText('Repetila'))
    await completar('secreta123', 'secreta124')
    expect(await screen.findByText('Las contraseñas no coinciden')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('manda el token del link y vuelve a ingresar', async () => {
    const fetchMock = simularFetch(() => new Response(null, { status: 204 }))
    renderConRutas(<RestablecerPage />, { ruta: '/restablecer?token=abc123', path: '/restablecer' })
    await completar('nuevaClave99')
    expect(await rutaActual()).toBe('/entrar?con=mail')
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toMatch(/\/api\/v1\/auth\/restablecer$/)
    expect(JSON.parse(String(init?.body))).toEqual({ token: 'abc123', nuevaPassword: 'nuevaClave99' })
    expect(screen.getByText('Listo, ya podés entrar con tu nueva contraseña')).toBeInTheDocument()
  })

  it('400 de link vencido: avisa y ofrece pedir otro', async () => {
    simularFetch(() =>
      problema(400, {
        title: 'Link inválido',
        detail: 'El link para restablecer la contraseña no es válido o venció',
      }),
    )
    renderConRutas(<RestablecerPage />, { ruta: '/restablecer?token=viejo', path: '/restablecer' })
    await completar('nuevaClave99')
    const aviso = await screen.findByRole('alert')
    expect(aviso).toHaveTextContent(MENSAJE_LINK_INVALIDO)
    expect(screen.getByRole('link', { name: 'Pedí un link nuevo' })).toHaveAttribute('href', '/recuperar')
  })
})
