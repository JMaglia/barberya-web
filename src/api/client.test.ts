import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, setManejadorSuscripcionVencida } from './client'
import { ApiError } from './errors'
import { LOCK_REFRESH } from './refresh'
import { clearToken, getToken, onSesionCerrada, setToken } from './tokenStore'

const REFRESH = '/api/v1/auth/refresh'

function json(status: number, cuerpo?: unknown, headers: Record<string, string> = {}): Response {
  return new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })
}

function problema(status: number, extra: Record<string, unknown> = {}, headers?: Record<string, string>) {
  return json(status, { title: 'Error', status, detail: `Detalle ${status}`, ...extra }, headers)
}

const tokenOk = (accessToken: string) => json(200, { accessToken, tipo: 'Bearer', expiraEnSegundos: 900 })

function authHeader(init?: RequestInit): string | undefined {
  return (init?.headers as Record<string, string> | undefined)?.Authorization
}

/** fetch simulado: responde según la URL y el token del pedido. */
function simularFetch(responder: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(responder(String(input), init)),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const llamadasA = (fetchMock: ReturnType<typeof simularFetch>, url: string) =>
  fetchMock.mock.calls.filter(([input]) => String(input) === url).length

beforeEach(() => {
  clearToken()
  setManejadorSuscripcionVencida(null)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiFetch', () => {
  it('agrega Authorization Bearer y credentials include', async () => {
    setToken('abc')
    const fetchMock = simularFetch(() => json(200, { ok: true }))

    await expect(api.get('/api/v1/me')).resolves.toEqual({ ok: true })

    const [, init] = fetchMock.mock.calls[0]
    expect(authHeader(init)).toBe('Bearer abc')
    expect(init?.credentials).toBe('include')
  })

  it('ante un 401 refresca, guarda el token nuevo y reintenta con él', async () => {
    setToken('viejo')
    const fetchMock = simularFetch((url, init) => {
      if (url === REFRESH) return tokenOk('nuevo')
      return authHeader(init) === 'Bearer nuevo' ? json(200, { id: 1 }) : problema(401)
    })

    await expect(api.get('/api/v1/me')).resolves.toEqual({ id: 1 })

    expect(llamadasA(fetchMock, REFRESH)).toBe(1)
    expect(getToken()).toBe('nuevo')
    const refresh = fetchMock.mock.calls.find(([input]) => String(input) === REFRESH)
    expect(refresh?.[1]?.method).toBe('POST')
    expect(refresh?.[1]?.credentials).toBe('include')
  })

  it('dos 401 simultáneos hacen un solo refresh', async () => {
    setToken('viejo')
    let liberarRefresh!: () => void
    const refreshPendiente = new Promise<void>((resolve) => (liberarRefresh = resolve))
    const fetchMock = simularFetch(async (url, init) => {
      if (url === REFRESH) {
        await refreshPendiente
        return tokenOk('nuevo')
      }
      return authHeader(init) === 'Bearer nuevo' ? json(200, { url }) : problema(401)
    })

    const pedidos = Promise.all([api.get('/api/v1/a'), api.get('/api/v1/b'), api.get('/api/v1/c')])
    await vi.waitFor(() => expect(llamadasA(fetchMock, REFRESH)).toBe(1))
    liberarRefresh()

    await expect(pedidos).resolves.toEqual([{ url: '/api/v1/a' }, { url: '/api/v1/b' }, { url: '/api/v1/c' }])
    expect(llamadasA(fetchMock, REFRESH)).toBe(1)
  })

  it('el refresh corre dentro del Web Lock compartido entre pestañas', async () => {
    const request = vi.fn((_nombre: string, fn: () => Promise<unknown>) => fn())
    vi.stubGlobal('navigator', { ...navigator, locks: { request } })
    setToken('viejo')
    simularFetch((url, init) => {
      if (url === REFRESH) return tokenOk('nuevo')
      return authHeader(init) === 'Bearer nuevo' ? json(200, {}) : problema(401)
    })

    await api.get('/api/v1/me')

    expect(request).toHaveBeenCalledTimes(1)
    expect(request.mock.calls[0][0]).toBe(LOCK_REFRESH)
  })

  it('si el refresh falla, cierra la sesión y lanza el 401', async () => {
    setToken('viejo')
    const alCerrar = vi.fn()
    const desuscribir = onSesionCerrada(alCerrar)
    const fetchMock = simularFetch((url) =>
      url === REFRESH ? problema(401, { title: 'Sesión vencida' }) : problema(401),
    )

    const error = await api.get('/api/v1/me').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(401)
    expect(getToken()).toBeNull()
    expect(alCerrar).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(2) // el pedido original y el refresh, sin reintento
    desuscribir()
  })

  it('un 401 de un endpoint sin auth (login) no refresca', async () => {
    const fetchMock = simularFetch(() => problema(401, { detail: 'Mail o contraseña incorrectos' }))

    const error = (await api
      .post('/api/v1/auth/login', {}, { auth: false })
      .catch((e: unknown) => e)) as ApiError

    expect(error.detail).toBe('Mail o contraseña incorrectos')
    expect(llamadasA(fetchMock, REFRESH)).toBe(0)
  })

  it('convierte un ProblemDetail en ApiError con codigo, detail y errores por campo', async () => {
    simularFetch(() =>
      problema(400, {
        title: 'Datos inválidos',
        detail: 'Revisá los datos ingresados',
        codigo: 'ALGO',
        errores: { email: 'Ingresá tu mail', '[0].desde': 'Hora inválida' },
      }),
    )

    const error = (await api.post('/api/v1/x', {}).catch((e: unknown) => e)) as ApiError

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 400,
      title: 'Datos inválidos',
      detail: 'Revisá los datos ingresados',
      codigo: 'ALGO',
      errores: { email: 'Ingresá tu mail', '[0].desde': 'Hora inválida' },
    })
  })

  it('con un cuerpo que no es JSON usa un mensaje genérico', async () => {
    simularFetch(() => new Response('<html>Bad Gateway</html>', { status: 502 }))

    const error = (await api.get('/api/v1/x').catch((e: unknown) => e)) as ApiError

    expect(error.status).toBe(502)
    expect(error.detail).toMatch(/salió mal/)
    expect(error.errores).toEqual({})
  })

  it('402 SUSCRIPCION_VENCIDA llama al manejador (ir al plan) y se tipa', async () => {
    const irAlPlan = vi.fn()
    setManejadorSuscripcionVencida(irAlPlan)
    simularFetch(() => problema(402, { codigo: 'SUSCRIPCION_VENCIDA' }))

    const error = (await api.get('/api/v1/agenda').catch((e: unknown) => e)) as ApiError

    expect(error.esSuscripcionVencida).toBe(true)
    expect(error.esReservasSuspendidas).toBe(false)
    expect(irAlPlan).toHaveBeenCalledTimes(1)
  })

  it('402 RESERVAS_SUSPENDIDAS se tipa sin mandar al plan', async () => {
    const irAlPlan = vi.fn()
    setManejadorSuscripcionVencida(irAlPlan)
    simularFetch(() => problema(402, { codigo: 'RESERVAS_SUSPENDIDAS' }))

    const error = (await api.post('/api/v1/barberias/1/turnos', {}).catch((e: unknown) => e)) as ApiError

    expect(error.esReservasSuspendidas).toBe(true)
    expect(error.esSuscripcionVencida).toBe(false)
    expect(irAlPlan).not.toHaveBeenCalled()
  })

  it('429 expone Retry-After en segundos', async () => {
    simularFetch(() => problema(429, { codigo: 'DEMASIADOS_INTENTOS' }, { 'Retry-After': '120' }))

    const error = (await api
      .post('/api/v1/auth/login', {}, { auth: false })
      .catch((e: unknown) => e)) as ApiError

    expect(error.esDemasiadosIntentos).toBe(true)
    expect(error.codigo).toBe('DEMASIADOS_INTENTOS')
    expect(error.retryAfterSegundos).toBe(120)
  })

  it('sin conexión lanza ApiError con status 0 y no cierra la sesión', async () => {
    setToken('abc')
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    )

    const error = (await api.get('/api/v1/me').catch((e: unknown) => e)) as ApiError

    expect(error.status).toBe(0)
    expect(getToken()).toBe('abc')
  })
})

describe('api.blob', () => {
  it('devuelve el cuerpo como Blob, con el token y sin pedir JSON', async () => {
    setToken('abc')
    const fetchMock = simularFetch(
      () => new Response('BEGIN:VCALENDAR', { status: 200, headers: { 'Content-Type': 'text/calendar' } }),
    )

    const blob = await api.blob('/api/v1/mis-turnos/5/calendario.ics')

    expect(await blob.text()).toBe('BEGIN:VCALENDAR')
    const [, init] = fetchMock.mock.calls[0]
    expect(authHeader(init)).toBe('Bearer abc')
    expect((init?.headers as Record<string, string>).Accept).toBe('*/*')
    expect(init?.method).toBe('GET')
  })

  it('ante un 401 refresca una vez y reintenta', async () => {
    setToken('viejo')
    const fetchMock = simularFetch((url, init) => {
      if (url === REFRESH) return tokenOk('nuevo')
      return authHeader(init) === 'Bearer nuevo' ? new Response('ICS', { status: 200 }) : problema(401)
    })

    const blob = await api.blob('/api/v1/mis-turnos/5/calendario.ics')

    expect(await blob.text()).toBe('ICS')
    expect(llamadasA(fetchMock, REFRESH)).toBe(1)
  })

  it('un error lanza ApiError con el detail', async () => {
    setToken('abc')
    simularFetch(() => problema(404, { detail: 'No encontramos ese turno' }))

    const error = (await api.blob('/api/v1/mis-turnos/5/calendario.ics').catch((e: unknown) => e)) as ApiError

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(404)
    expect(error.detail).toBe('No encontramos ese turno')
  })
})
