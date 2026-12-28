import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { MeResponse } from '../../../api/types'
import {
  authFalso,
  json,
  problema,
  renderConRutas,
  rutaActual,
  simularFetch,
  tokenDePrueba,
  usuarioDePrueba,
} from '../../../test/renderConRutas'
import { IngresarClientePage } from './IngresarClientePage'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

const MAIL = 'lucas@example.com'
const sinPerfil: MeResponse = { ...usuarioDePrueba, nombre: null, telefono: null, perfilCompleto: false }

const demasiadosIntentos = (segundos: number) =>
  problema(
    429,
    {
      title: 'Demasiados intentos',
      detail: 'Hiciste demasiados intentos. Probá de nuevo en 2 minutos.',
      codigo: 'DEMASIADOS_INTENTOS',
    },
    { 'Retry-After': String(segundos) },
  )

/** Backend feliz: el código se manda y "123456" es el correcto. */
function backendOk() {
  return simularFetch((url, _metodo, body) => {
    if (url.endsWith('/auth/codigo/solicitar')) return json(200, { mensaje: 'ok' })
    if (url.endsWith('/auth/codigo/verificar')) {
      return (body as { codigo: string }).codigo === '123456'
        ? json(200, tokenDePrueba)
        : problema(401, { title: 'No autorizado', detail: 'El código no es válido o venció' })
    }
    if (url.endsWith('/auth/google')) return json(200, tokenDePrueba)
    return json(404)
  })
}

async function pedirCodigo(user = userEvent.setup()) {
  await user.type(screen.getByLabelText('Mail'), MAIL)
  await user.click(screen.getByRole('button', { name: 'Enviarme un código' }))
  await screen.findByLabelText('Código')
  return user
}

describe('IngresarClientePage: paso del mail', () => {
  it('muestra el título, el separador y valida el mail', async () => {
    const fetchMock = backendOk()
    renderConRutas(<IngresarClientePage />, { ruta: '/ingresar' })
    expect(screen.getByRole('heading', { name: 'Ingresá para sacar turno' })).toBeInTheDocument()
    expect(screen.getByText('o con tu mail')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Mail'), 'lucas@')
    await userEvent.click(screen.getByRole('button', { name: 'Enviarme un código' }))
    expect(await screen.findByText('El mail no es válido')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('pedir el código pasa al segundo paso con el mail y el foco en el código', async () => {
    const fetchMock = backendOk()
    renderConRutas(<IngresarClientePage />, { ruta: '/ingresar?volver=/mis-turnos' })
    await pedirCodigo()

    expect(screen.getByText(MAIL)).toBeInTheDocument()
    expect(screen.getByLabelText('Código')).toHaveFocus()
    expect(screen.getByLabelText('Código')).toHaveAttribute('autocomplete', 'one-time-code')
    expect(screen.getByLabelText('Código')).toHaveAttribute('inputmode', 'numeric')
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toMatch(/\/api\/v1\/auth\/codigo\/solicitar$/)
    expect(JSON.parse(String(init?.body))).toEqual({ email: MAIL })
  })

  it('"Cambiar mail" vuelve al primer paso con el mail cargado y el foco en él', async () => {
    backendOk()
    renderConRutas(<IngresarClientePage />, { ruta: '/ingresar' })
    const user = await pedirCodigo()
    await user.click(screen.getByRole('button', { name: 'Cambiar mail' }))
    const mail = await screen.findByLabelText('Mail')
    expect(mail).toHaveValue(MAIL)
    expect(mail).toHaveFocus()
  })

  it('429 al pedir el código: muestra la espera y deshabilita el botón', async () => {
    simularFetch(() => demasiadosIntentos(120))
    renderConRutas(<IngresarClientePage />, { ruta: '/ingresar' })
    await userEvent.type(screen.getByLabelText('Mail'), MAIL)
    await userEvent.click(screen.getByRole('button', { name: 'Enviarme un código' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Probá de nuevo en 2 minutos')
    expect(screen.getByRole('button', { name: 'Probá de nuevo en 2:00' })).toBeDisabled()
  })

  it('después de un 429, con otro mail se puede pedir; al volver al mismo mail, se bloquea otra vez', async () => {
    const fetchMock = simularFetch((_url, _metodo, body) =>
      (body as { email: string }).email === MAIL ? demasiadosIntentos(120) : json(200, { mensaje: 'ok' }),
    )
    const user = userEvent.setup()
    renderConRutas(<IngresarClientePage />, { ruta: '/ingresar' })
    const mail = screen.getByLabelText('Mail')
    await user.type(mail, MAIL)
    await user.click(screen.getByRole('button', { name: 'Enviarme un código' }))
    expect(await screen.findByRole('button', { name: 'Probá de nuevo en 2:00' })).toBeDisabled()

    // Otro mail: el límite es por mail, así que se habilita y el aviso del 429 se va.
    await user.clear(mail)
    await user.type(mail, 'otro@example.com')
    expect(screen.getByRole('button', { name: 'Enviarme un código' })).toBeEnabled()
    expect(screen.queryByText(/Probá de nuevo en 2 minutos/)).not.toBeInTheDocument()

    // El mismo mail (con mayúsculas y espacios): sigue bloqueado mientras corre la espera.
    await user.clear(mail)
    await user.type(mail, ` ${MAIL.toUpperCase()} `)
    expect(screen.getByRole('button', { name: /Probá de nuevo en / })).toBeDisabled()

    // Y con el otro mail, el pedido sale.
    await user.clear(mail)
    await user.type(mail, 'otro@example.com')
    await user.click(screen.getByRole('button', { name: 'Enviarme un código' }))
    expect(await screen.findByLabelText('Código')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('si ya tenía sesión, va directo a volver', async () => {
    backendOk()
    renderConRutas(<IngresarClientePage />, {
      ruta: '/ingresar?volver=/barberia-lucas',
      auth: authFalso({ usuario: usuarioDePrueba, autenticado: true, perfilCompleto: true }),
    })
    expect(await rutaActual()).toBe('/barberia-lucas')
  })

  it('muestra el nombre de la barbería de la que viene', async () => {
    simularFetch((url) =>
      url.endsWith('/api/v1/public/barberias/barberia-lucas')
        ? json(200, { nombre: 'Barbería Lucas', slug: 'barberia-lucas' })
        : json(404),
    )
    renderConRutas(<IngresarClientePage />, { ruta: '/ingresar?volver=/barberia-lucas/reservar' })
    expect(await screen.findByRole('heading', { name: 'Barbería Lucas' })).toBeInTheDocument()
  })
})

describe('IngresarClientePage: paso del código', () => {
  it('código correcto con perfil completo: guarda el token y navega a volver', async () => {
    const fetchMock = backendOk()
    const { auth } = renderConRutas(<IngresarClientePage />, {
      ruta: '/ingresar?volver=%2Fbarberia-lucas%2Freservar%3Fservicio%3D3',
    })
    const user = await pedirCodigo()
    await user.type(screen.getByLabelText('Código'), '123456')

    expect(await rutaActual()).toBe('/barberia-lucas/reservar?servicio=3')
    expect(auth.login).toHaveBeenCalledWith(tokenDePrueba)
    const verificar = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/codigo/verificar'))
    expect(JSON.parse(String(verificar?.[1]?.body))).toEqual({
      email: MAIL,
      codigo: '123456',
      mantenerSesion: true,
    })
  })

  it('sin volver, va al inicio', async () => {
    backendOk()
    renderConRutas(<IngresarClientePage />, { ruta: '/ingresar' })
    const user = await pedirCodigo()
    await user.type(screen.getByLabelText('Código'), '123456')
    expect(await rutaActual()).toBe('/')
  })

  it('con perfil incompleto, manda a completar el perfil conservando volver', async () => {
    backendOk()
    renderConRutas(<IngresarClientePage />, {
      ruta: '/ingresar?volver=/mis-turnos',
      auth: authFalso({}, sinPerfil),
    })
    const user = await pedirCodigo()
    await user.type(screen.getByLabelText('Código'), '123456')
    expect(await rutaActual()).toBe('/completar-perfil?volver=%2Fmis-turnos')
  })

  it.each(['https://evil.com', '//evil.com', '/\\evil.com'])(
    'ignora un volver externo (%s)',
    async (volver) => {
      backendOk()
      renderConRutas(<IngresarClientePage />, { ruta: `/ingresar?volver=${encodeURIComponent(volver)}` })
      const user = await pedirCodigo()
      await user.type(screen.getByLabelText('Código'), '123456')
      expect(await rutaActual()).toBe('/')
    },
  )

  it('pegar el código completo (con espacios) lo limpia y lo envía solo', async () => {
    const fetchMock = backendOk()
    renderConRutas(<IngresarClientePage />, { ruta: '/ingresar?volver=/mis-turnos' })
    const user = await pedirCodigo()
    await user.click(screen.getByLabelText('Código'))
    await user.paste('123 456')
    expect(await rutaActual()).toBe('/mis-turnos')
    const verificar = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/codigo/verificar'))
    expect(JSON.parse(String(verificar?.[1]?.body))).toMatchObject({ codigo: '123456' })
  })

  it('no acepta letras en el código', async () => {
    backendOk()
    renderConRutas(<IngresarClientePage />, { ruta: '/ingresar' })
    const user = await pedirCodigo()
    await user.type(screen.getByLabelText('Código'), '12ab3')
    expect(screen.getByLabelText('Código')).toHaveValue('123')
  })

  it('código incorrecto: muestra el error bajo el campo, lo vacía y no navega', async () => {
    backendOk()
    const { auth } = renderConRutas(<IngresarClientePage />, { ruta: '/ingresar' })
    const user = await pedirCodigo()
    await user.type(screen.getByLabelText('Código'), '000000')

    expect(await screen.findByText('El código no es válido o venció')).toBeInTheDocument()
    const campo = screen.getByLabelText('Código')
    expect(campo).toHaveValue('')
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(campo).toHaveFocus()
    expect(auth.login).not.toHaveBeenCalled()
  })

  it('429 al verificar: muestra el aviso y deshabilita hasta que pasa el Retry-After', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    simularFetch((url) =>
      url.endsWith('/codigo/solicitar') ? json(200, { mensaje: 'ok' }) : demasiadosIntentos(65),
    )
    renderConRutas(<IngresarClientePage />, { ruta: '/ingresar' })
    await pedirCodigo(user)
    await user.type(screen.getByLabelText('Código'), '123456')

    expect(await screen.findByRole('alert')).toHaveTextContent('Probá de nuevo en 2 minutos')
    expect(screen.getByRole('button', { name: 'Probá de nuevo en 1:05' })).toBeDisabled()
    for (let i = 0; i < 65; i++) {
      await act(() => vi.advanceTimersByTimeAsync(1000))
    }
    expect(screen.getByRole('button', { name: 'Ingresar' })).toBeEnabled()
  })

  it('"Reenviar código" espera 30 s; un 429 al reenviar usa el Retry-After', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    let pedidos = 0
    simularFetch((url) => {
      if (url.endsWith('/codigo/solicitar'))
        return ++pedidos === 1 ? json(200, { mensaje: 'ok' }) : demasiadosIntentos(120)
      return json(404)
    })
    renderConRutas(<IngresarClientePage />, { ruta: '/ingresar' })
    await pedirCodigo(user)

    expect(screen.getByRole('button', { name: 'Reenviar código en 0:30' })).toBeDisabled()
    for (let i = 0; i < 30; i++) {
      await act(() => vi.advanceTimersByTimeAsync(1000))
    }
    await user.click(screen.getByRole('button', { name: 'Reenviar código' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Probá de nuevo en 2 minutos')
    expect(screen.getByRole('button', { name: 'Reenviar código en 2:00' })).toBeDisabled()
  })

  it('reenviar el código con éxito avisa y vuelve a esperar', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const fetchMock = backendOk()
    renderConRutas(<IngresarClientePage />, { ruta: '/ingresar' })
    await pedirCodigo(user)
    for (let i = 0; i < 30; i++) {
      await act(() => vi.advanceTimersByTimeAsync(1000))
    }
    await user.click(screen.getByRole('button', { name: 'Reenviar código' }))
    expect(await screen.findByText('Te mandamos un código nuevo')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reenviar código en 0:30' })).toBeDisabled()
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/codigo/solicitar'))).toHaveLength(2)
  })
})

describe('IngresarClientePage: Google', () => {
  it('sin VITE_GOOGLE_CLIENT_ID el botón queda deshabilitado con el aviso', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '')
    backendOk()
    renderConRutas(<IngresarClientePage />, { ruta: '/ingresar' })
    expect(screen.getByRole('button', { name: 'Continuar con Google' })).toBeDisabled()
    expect(screen.getByText('Google no está configurado en este entorno')).toBeInTheDocument()
  })

  it('con client id usa el botón de Google y manda el credential a /auth/google', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-id-de-prueba')
    let callback: ((respuesta: { credential: string }) => void) | undefined
    const gis: GoogleIdentity = {
      initialize: vi.fn((config) => {
        callback = config.callback
      }),
      renderButton: vi.fn(),
      cancel: vi.fn(),
    }
    vi.stubGlobal('google', { accounts: { id: gis } })
    const fetchMock = backendOk()
    const { auth } = renderConRutas(<IngresarClientePage />, { ruta: '/ingresar?volver=/mis-turnos' })

    await vi.waitFor(() => expect(gis.renderButton).toHaveBeenCalled())
    expect(gis.initialize).toHaveBeenCalledWith(expect.objectContaining({ client_id: 'client-id-de-prueba' }))
    expect(vi.mocked(gis.renderButton).mock.calls[0][1]).toMatchObject({
      text: 'continue_with',
      shape: 'pill',
    })
    // Sin esto, en tema oscuro el iframe del botón queda con un recuadro blanco.
    expect(vi.mocked(gis.renderButton).mock.calls[0][0]).toHaveClass('scheme-light')

    act(() => callback?.({ credential: 'id-token-de-google' }))
    expect(await rutaActual()).toBe('/mis-turnos')
    expect(auth.login).toHaveBeenCalledWith(tokenDePrueba)
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toMatch(/\/api\/v1\/auth\/google$/)
    expect(JSON.parse(String(init?.body))).toEqual({ idToken: 'id-token-de-google', mantenerSesion: true })
  })

  it('si el backend rechaza el token de Google, muestra el detalle', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-id-de-prueba')
    let callback: ((respuesta: { credential: string }) => void) | undefined
    vi.stubGlobal('google', {
      accounts: {
        id: {
          initialize: (config: { callback: typeof callback }) => (callback = config.callback),
          renderButton: vi.fn(),
          cancel: vi.fn(),
        },
      },
    })
    simularFetch(() => problema(401, { detail: 'No pudimos verificar tu cuenta de Google' }))
    renderConRutas(<IngresarClientePage />, { ruta: '/ingresar' })
    await vi.waitFor(() => expect(callback).toBeDefined())
    act(() => callback?.({ credential: 'token-malo' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos verificar tu cuenta de Google')
  })
})
