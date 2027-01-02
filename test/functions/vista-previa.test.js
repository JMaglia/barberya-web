import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { onRequest } from '../../functions/[slug].js'

const ORIGEN = 'https://back.example.com'
const INDEX = '<!doctype html><html><head><title>BarberYA</title></head><body></body></html>'
const WHATSAPP = 'WhatsApp/2.24.6.77 A'
const acosta = { nombre: 'Acosta Barber Club', slug: 'acosta-barber-club', direccion: null }

/** HTMLRewriter es de Cloudflare: acá alcanza con agregar al final del elemento. El real se prueba con wrangler. */
class HTMLRewriterFalso {
  on(selector, { element }) {
    this.selector = selector
    this.element = element
    return this
  }
  transform(respuesta) {
    let agregado = ''
    this.element({ append: (html) => (agregado += html) })
    const cuerpo = respuesta
      .text()
      .then((html) => html.replace(`</${this.selector}>`, () => `${agregado}</${this.selector}>`))
    return new Response(
      new ReadableStream({
        async start(c) {
          c.enqueue(new TextEncoder().encode(await cuerpo))
          c.close()
        },
      }),
      respuesta,
    )
  }
}

beforeEach(() => vi.stubGlobal('HTMLRewriter', HTMLRewriterFalso))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function simularBack(responder = () => Response.json(acosta)) {
  const fetchMock = vi.fn(async () => responder())
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** Caché de Cloudflare, en memoria. */
function simularCache() {
  const guardadas = new Map()
  vi.stubGlobal('caches', {
    default: {
      match: async (url) => guardadas.get(url)?.clone(),
      put: async (url, respuesta) => void guardadas.set(url, respuesta),
    },
  })
  return guardadas
}

function pedir(
  slug = 'acosta-barber-club',
  { ua = WHATSAPP, method = 'GET', env = { API_ORIGIN: ORIGEN } } = {},
) {
  return onRequest({
    request: new Request(`https://barberya.com.ar/${slug}`, {
      method,
      headers: { 'User-Agent': ua, 'CF-Connecting-IP': '203.0.113.7' },
    }),
    params: { slug },
    env,
    waitUntil: () => {},
    next: async () => new Response(INDEX, { headers: { 'Content-Type': 'text/html', ETag: '"abc"' } }),
  })
}

/** Contenido de cada etiqueta, ya decodificado, y las etiquetas que no esperábamos en el <head>. */
async function leer(respuesta) {
  const html = await respuesta.text()
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const meta = (clave) =>
    doc.querySelector(`meta[property="${clave}"], meta[name="${clave}"]`)?.getAttribute('content')
  return { html, doc, meta }
}

async function esperarSinCambios(respuesta) {
  expect(respuesta.status).toBe(200)
  expect(respuesta.headers.get('ETag')).toBe('"abc"')
  expect(await respuesta.text()).toBe(INDEX)
}

describe('vista previa de /<slug>: bots', () => {
  it('agrega las etiquetas de la barbería', async () => {
    const fetchMock = simularBack()
    const respuesta = await pedir()
    expect(fetchMock.mock.calls[0][0]).toBe(`${ORIGEN}/api/v1/public/barberias/acosta-barber-club`)
    expect(fetchMock.mock.calls[0][1].headers['X-Forwarded-For']).toBe('203.0.113.7')
    expect(respuesta.headers.get('ETag')).toBeNull()

    const { meta, html } = await leer(respuesta)
    expect(html).toContain('<title>BarberYA</title>')
    expect(meta('og:type')).toBe('website')
    expect(meta('og:url')).toBe('https://barberya.com.ar/acosta-barber-club')
    expect(meta('og:title')).toBe('Acosta Barber Club · Reservá tu turno')
    expect(meta('og:description')).toBe('Elegí día y hora en segundos, sin escribir por WhatsApp.')
    expect(meta('og:image')).toBe('https://barberya.com.ar/og-barberia.jpg')
    expect(meta('og:image:width')).toBe('1200')
    expect(meta('og:image:height')).toBe('630')
    expect(meta('twitter:card')).toBe('summary_large_image')
    expect(meta('twitter:image')).toBe('https://barberya.com.ar/og-barberia.jpg')
  })

  it('suma la dirección si es corta', async () => {
    simularBack(() => Response.json({ ...acosta, direccion: 'Rivadavia 1234' }))
    expect((await leer(await pedir())).meta('og:description')).toMatch(/WhatsApp\. Rivadavia 1234\.$/)
    simularBack(() => Response.json({ ...acosta, direccion: 'x'.repeat(200) }))
    expect((await leer(await pedir())).meta('og:description')).toMatch(/WhatsApp\.$/)
  })

  it('escapa el nombre y la dirección: no se puede meter HTML', async () => {
    const nombre = `"><script>alert('x')</script> Pelo & Barba $& </head>`
    simularBack(() => Response.json({ nombre, direccion: '"><img src=x>' }))
    const { meta, doc, html } = await leer(await pedir())
    expect(meta('og:title')).toBe(`${nombre} · Reservá tu turno`)
    expect(html).toContain('&quot;&gt;&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt; Pelo &amp; Barba')
    expect(doc.querySelector('script, img')).toBeNull()
  })

  it.each([
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    'Facebot',
    'WhatsApp/2.23.20.0 i',
    'Instagram 400.0.0 (bot)',
    'Twitterbot/1.0',
    'TelegramBot (like TwitterBot)',
    'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
    'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)',
    'LinkedInBot/1.0 (compatible; Mozilla/5.0)',
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Safari/605.1.15 (Applebot/0.1)',
    'Mozilla/5.0 (compatible; Pinterestbot/1.0; +http://www.pinterest.com/bot.html)',
    'Mozilla/5.0 (compatible; Embedly/0.2; +http://support.embed.ly/)',
  ])('reconoce a %s', async (ua) => {
    simularBack()
    expect((await leer(await pedir(undefined, { ua }))).meta('og:title')).toMatch(/^Acosta/)
  })
})

describe('vista previa de /<slug>: index.html sin cambios', () => {
  it.each([
    [
      'un navegador',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
    ],
    [
      'el navegador interno de Instagram',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 400.0.0 (iPhone17,1)',
    ],
    ['el navegador interno de Pinterest', 'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 [Pinterest/iOS]'],
    ['sin user-agent', ''],
  ])('%s: sin consultar al back', async (_, ua) => {
    const fetchMock = simularBack()
    await esperarSinCambios(await pedir(undefined, { ua }))
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    'entrar',
    'registro',
    'terminos',
    'panel',
    'landing',
    'mis-turnos',
    'robots.txt',
    'Con%20Espacio',
  ])('/%s no es una barbería: sin consultar al back', async (slug) => {
    const fetchMock = simularBack()
    await esperarSinCambios(await pedir(slug))
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    ['el slug no existe', () => new Response('{}', { status: 404 })],
    ['el back falla', () => new Response('error', { status: 502 })],
    ['el back no manda JSON', () => new Response('<html>')],
    ['falta el nombre', () => Response.json({})],
    [
      'no hay conexión',
      () => {
        throw new TypeError('fetch failed')
      },
    ],
  ])('si %s', async (_, responder) => {
    simularBack(responder)
    await esperarSinCambios(await pedir())
  })

  it('sin API_ORIGIN', async () => {
    const fetchMock = simularBack()
    await esperarSinCambios(await pedir(undefined, { env: {} }))
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('si el back tarda, espera 1,5 s y nada más', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    )
    let respuesta
    void pedir().then((r) => (respuesta = r))
    await vi.advanceTimersByTimeAsync(1400)
    expect(respuesta).toBeUndefined()
    await vi.advanceTimersByTimeAsync(100)
    await esperarSinCambios(respuesta)
  })
})

describe('vista previa de /<slug>: caché', () => {
  it('guarda unos minutos la respuesta buena', async () => {
    const guardadas = simularCache()
    const fetchMock = simularBack()
    await pedir()
    expect((await leer(await pedir())).meta('og:title')).toMatch(/^Acosta/)
    expect(fetchMock).toHaveBeenCalledOnce()
    expect([...guardadas.values()][0].headers.get('Cache-Control')).toBe('max-age=600')
  })

  it('no guarda los errores', async () => {
    const guardadas = simularCache()
    simularBack(() => new Response('{}', { status: 404 }))
    await pedir()
    expect(guardadas.size).toBe(0)
  })
})
