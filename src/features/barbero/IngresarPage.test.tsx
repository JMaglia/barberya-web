import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { MeResponse } from '../../api/types'
import {
  authFalso,
  json,
  problema,
  renderConRutas,
  rutaActual,
  simularFetch,
  tokenDePrueba,
  usuarioDePrueba,
} from '../../test/renderConRutas'
import { IngresarPage, MENSAJE_CREDENCIALES_INVALIDAS } from './IngresarPage'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

async function completarYEnviar(user = userEvent.setup()) {
  await user.type(screen.getByLabelText('Mail'), 'lucas@example.com')
  await user.type(screen.getByLabelText('Contraseña'), 'secreta123')
  await user.click(screen.getByRole('button', { name: 'Ingresar' }))
}

function loginOk() {
  return simularFetch((url) => (url.endsWith('/api/v1/auth/login') ? json(200, tokenDePrueba) : json(404)))
}

describe('IngresarPage: validaciones', () => {
  it('pide mail y contraseña', async () => {
    const fetchMock = loginOk()
    renderConRutas(<IngresarPage />, { ruta: '/entrar?con=mail' })
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect(await screen.findByText('Ingresá tu mail')).toBeInTheDocument()
    expect(screen.getByText('Ingresá tu contraseña')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rechaza un mail inválido', async () => {
    loginOk()
    renderConRutas(<IngresarPage />, { ruta: '/entrar?con=mail' })
    await userEvent.type(screen.getByLabelText('Mail'), 'lucas@')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect(await screen.findByText('El mail no es válido')).toBeInTheDocument()
  })

  it('manda mantenerSesion (marcado por defecto)', async () => {
    const fetchMock = loginOk()
    renderConRutas(<IngresarPage />, { ruta: '/entrar?con=mail' })
    expect(screen.getByRole('checkbox', { name: 'Mantener sesión iniciada' })).toBeChecked()
    await completarYEnviar()
    await rutaActual()
    const [, init] = fetchMock.mock.calls[0]
    expect(JSON.parse(String(init?.body))).toEqual({
      email: 'lucas@example.com',
      password: 'secreta123',
      mantenerSesion: true,
    })
  })
})

describe('IngresarPage: redirección por rol', () => {
  const casos: Array<[string, MeResponse, string, string]> = [
    [
      'DUENO con barbería → panel',
      { ...usuarioDePrueba, rol: 'DUENO', barberiaId: 3 },
      '/entrar?con=mail',
      '/panel',
    ],
    [
      'sin barbería desde la entrada del barbero → crear barbería',
      usuarioDePrueba,
      '/entrar?volver=%2Fpanel%2Fcrear-barberia',
      '/panel/crear-barberia',
    ],
    ['cliente → mis turnos', usuarioDePrueba, '/entrar?con=mail', '/mis-turnos'],
  ]

  it.each(casos)('%s', async (_, me, ruta, destino) => {
    loginOk()
    const auth = authFalso({}, me)
    renderConRutas(<IngresarPage />, { ruta, path: '/entrar', auth })
    await completarYEnviar()
    expect(await rutaActual()).toBe(destino)
    expect(auth.login).toHaveBeenCalledWith(tokenDePrueba)
  })

  it('si ya tenía sesión, va directo a su pantalla', async () => {
    const dueno = { ...usuarioDePrueba, rol: 'DUENO' as const, barberiaId: 3 }
    renderConRutas(<IngresarPage />, {
      ruta: '/entrar?con=mail',
      auth: authFalso({ usuario: dueno, autenticado: true, rol: 'DUENO', barberiaId: 3 }),
    })
    expect(await rutaActual()).toBe('/panel')
  })
})

describe('IngresarPage: errores', () => {
  it('401: mail o contraseña incorrectos', async () => {
    simularFetch(() => problema(401, { title: 'No autorizado', detail: 'Mail o contraseña incorrectos' }))
    const auth = authFalso()
    renderConRutas(<IngresarPage />, { ruta: '/entrar?con=mail', auth })
    await completarYEnviar()
    expect(await screen.findByRole('alert')).toHaveTextContent(MENSAJE_CREDENCIALES_INVALIDAS)
    expect(auth.login).not.toHaveBeenCalled()
  })

  it('429: muestra el detalle y deshabilita el botón hasta que pasa el Retry-After', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    simularFetch(() =>
      problema(
        429,
        {
          title: 'Demasiados intentos',
          detail: 'Hiciste demasiados intentos. Probá de nuevo en 1 minuto(s).',
          codigo: 'DEMASIADOS_INTENTOS',
        },
        { 'Retry-After': '65' },
      ),
    )
    renderConRutas(<IngresarPage />, { ruta: '/entrar?con=mail' })
    await completarYEnviar(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Hiciste demasiados intentos')
    const boton = screen.getByRole('button', { name: 'Probá de nuevo en 1:05' })
    expect(boton).toBeDisabled()

    for (let i = 0; i < 65; i++) {
      await act(() => vi.advanceTimersByTimeAsync(1000))
    }
    expect(screen.getByRole('button', { name: 'Ingresar' })).toBeEnabled()
  })

  it('sin conexión muestra el aviso', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    )
    renderConRutas(<IngresarPage />, { ruta: '/entrar?con=mail' })
    await completarYEnviar()
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectarnos')
  })
})

describe('IngresarPage: cliente o barbero', () => {
  it.each(['/entrar', '/entrar?volver=https%3A%2F%2Fevil.com'])(
    'en %s pregunta quién entra',
    async (ruta) => {
      renderConRutas(<IngresarPage />, { ruta })
      expect(await screen.findByRole('heading', { name: '¿Cómo querés entrar?' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: /Soy cliente/ })).toHaveAttribute(
        'href',
        '/ingresar?volver=%2Fmis-turnos',
      )
      expect(screen.getByRole('link', { name: /Soy barbero/ })).toHaveAttribute(
        'href',
        '/entrar?volver=%2Fpanel%2Fcrear-barberia',
      )
    },
  )

  it('con destino no pregunta: el barbero ve su login', async () => {
    renderConRutas(<IngresarPage />, { ruta: '/entrar?volver=%2Fpanel%2Fcrear-barberia' })
    expect(await screen.findByRole('heading', { name: 'Ingresá a tu barbería' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Entrá por acá' })).toHaveAttribute(
      'href',
      '/ingresar?volver=%2Fmis-turnos',
    )
  })
})
