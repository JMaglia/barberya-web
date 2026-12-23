import { afterEach, describe, expect, it, vi } from 'vitest'
import { onRequest } from '../../functions/api/[[path]].js'

const ORIGEN = 'https://back.example.com'

afterEach(() => {
  vi.unstubAllGlobals()
})

function simularFetch(respuesta = new Response('{}', { status: 200 })) {
  const fetchMock = vi.fn(async () => respuesta)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('proxy /api/* de Cloudflare Pages', () => {
  it('reenvía a API_ORIGIN con el /api y la query, sin barra doble', async () => {
    const fetchMock = simularFetch()
    await onRequest({
      request: new Request('https://barberya.com.ar/api/v1/turnos?desde=2026-12-01&x=1'),
      env: { API_ORIGIN: ORIGEN + '/' },
    })
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(fetchMock.mock.calls[0][0]).toBe(`${ORIGEN}/api/v1/turnos?desde=2026-12-01&x=1`)
  })

  it('pisa X-Forwarded-For con CF-Connecting-IP y pasa los demás headers', async () => {
    const fetchMock = simularFetch()
    await onRequest({
      request: new Request('https://barberya.com.ar/api/v1/me', {
        headers: {
          'CF-Connecting-IP': '203.0.113.7',
          'X-Forwarded-For': '1.2.3.4',
          Authorization: 'Bearer abc',
          Cookie: 'refresh=xyz',
        },
      }),
      env: { API_ORIGIN: ORIGEN },
    })
    const headers = fetchMock.mock.calls[0][1].headers
    expect(headers.get('X-Forwarded-For')).toBe('203.0.113.7')
    expect(headers.get('Authorization')).toBe('Bearer abc')
    expect(headers.get('Cookie')).toBe('refresh=xyz')
    expect(headers.get('host')).toBeNull()
  })

  it('sin CF-Connecting-IP no deja pasar un X-Forwarded-For inventado', async () => {
    const fetchMock = simularFetch()
    await onRequest({
      request: new Request('https://barberya.com.ar/api/v1/me', {
        headers: { 'X-Forwarded-For': '1.2.3.4' },
      }),
      env: { API_ORIGIN: ORIGEN },
    })
    expect(fetchMock.mock.calls[0][1].headers.get('X-Forwarded-For')).toBeNull()
  })

  it('reenvía el método y el body, y no sigue redirecciones', async () => {
    const fetchMock = simularFetch()
    await onRequest({
      request: new Request('https://barberya.com.ar/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'a@b.com' }),
      }),
      env: { API_ORIGIN: ORIGEN },
    })
    const init = fetchMock.mock.calls[0][1]
    expect(init.method).toBe('POST')
    expect(init.redirect).toBe('manual')
    expect(await new Response(init.body).text()).toBe('{"email":"a@b.com"}')
  })

  it('en GET no manda body', async () => {
    const fetchMock = simularFetch()
    await onRequest({
      request: new Request('https://barberya.com.ar/api/v1/me'),
      env: { API_ORIGIN: ORIGEN },
    })
    expect(fetchMock.mock.calls[0][1].body).toBeUndefined()
  })

  it('devuelve la respuesta del back tal cual, con status y Set-Cookie', async () => {
    const headers = new Headers({ 'Content-Type': 'application/json', 'Retry-After': '30' })
    headers.append('Set-Cookie', 'refresh=nuevo; HttpOnly; Secure; SameSite=Lax; Path=/api')
    headers.append('Set-Cookie', 'otra=1; Path=/')
    simularFetch(new Response('{"ok":true}', { status: 429, headers }))

    const respuesta = await onRequest({
      request: new Request('https://barberya.com.ar/api/v1/auth/refresh', { method: 'POST' }),
      env: { API_ORIGIN: ORIGEN },
    })
    expect(respuesta.status).toBe(429)
    expect(respuesta.headers.get('Retry-After')).toBe('30')
    expect(respuesta.headers.getSetCookie()).toEqual([
      'refresh=nuevo; HttpOnly; Secure; SameSite=Lax; Path=/api',
      'otra=1; Path=/',
    ])
    expect(await respuesta.text()).toBe('{"ok":true}')
  })

  it('sin API_ORIGIN responde 500 con un ProblemDetail y no llama al back', async () => {
    const fetchMock = simularFetch()
    const respuesta = await onRequest({ request: new Request('https://barberya.com.ar/api/v1/me'), env: {} })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(respuesta.status).toBe(500)
    expect(respuesta.headers.get('Content-Type')).toBe('application/problem+json')
    expect((await respuesta.json()).detail).toMatch(/API_ORIGIN/)
  })

  it('si el back no responde, devuelve 502', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('fetch failed')
      }),
    )
    const respuesta = await onRequest({
      request: new Request('https://barberya.com.ar/api/v1/me'),
      env: { API_ORIGIN: ORIGEN },
    })
    expect(respuesta.status).toBe(502)
  })
})
