import { SLUG_FORMATO } from '../src/lib/slug.ts'
import { esSlugReservado } from '../src/routes/slugsReservados.ts'

/**
 * Vista previa del link de una barbería (/<slug>) en WhatsApp, Instagram, etc. Esos bots no ejecutan JS: reciben el
 * index.html con las etiquetas de la barbería en el <head>. Las personas reciben el index.html al instante, sin
 * consultar al back. Ante cualquier problema (back dormido, slug que no existe), el index.html va sin cambios.
 *
 * Solo atiende rutas de un segmento. Los archivos estáticos ni llegan acá (public/_routes.json).
 */

const SITIO = 'https://barberya.com.ar'
const ESPERA_MAXIMA_MS = 1500
const CACHE_SEGUNDOS = 600
const DIRECCION_LARGO_MAX = 80

/**
 * Bots que arman vistas previas. Los navegadores internos de Instagram y Pinterest también se nombran en el user-agent
 * ("Mozilla/5.0 (iPhone…) … Instagram 400…"), pero ahí hay una persona: por eso esos dos van con más detalle.
 */
const BOT_DE_VISTA_PREVIA = new RegExp(
  [
    'facebookexternalhit',
    'Facebot',
    'WhatsApp/',
    '^Instagram',
    'Twitterbot',
    'TelegramBot',
    'Slackbot',
    'Slack-ImgProxy',
    'Discordbot',
    'LinkedInBot',
    'Googlebot',
    'Applebot',
    'Pinterestbot',
    'Pinterest/0\\.',
    'Embedly',
    'redditbot',
    'SkypeUriPreview',
    'Iframely',
  ].join('|'),
  'i',
)

export async function onRequest(contexto) {
  const { request, params, next } = contexto
  const slug = String(params.slug)
  const esBarberia = SLUG_FORMATO.test(slug) && !esSlugReservado(slug)
  const esBot = BOT_DE_VISTA_PREVIA.test(request.headers.get('User-Agent') ?? '')
  if (request.method !== 'GET' || !esBarberia || !esBot) return next()

  const [index, barberia] = await Promise.all([next(), conTope(pedirBarberia(contexto, slug))])
  if (!barberia || index.status !== 200) return index

  // El contenido cambia: el ETag y el largo del index.html original ya no valen.
  const respuesta = new Response(index.body, index)
  respuesta.headers.delete('ETag')
  respuesta.headers.delete('Content-Length')
  return new HTMLRewriter()
    .on('head', { element: (head) => void head.append(etiquetas(barberia, slug), { html: true }) })
    .transform(respuesta)
}

/** El resultado, o null si tarda más de ESPERA_MAXIMA_MS. */
async function conTope(promesa) {
  let timer
  const tope = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), ESPERA_MAXIMA_MS)
  })
  try {
    return await Promise.race([promesa, tope])
  } finally {
    clearTimeout(timer)
  }
}

/** Los datos públicos de la barbería (el mismo endpoint que usa la página), o null. Nunca falla. */
async function pedirBarberia({ request, env, waitUntil }, slug) {
  const origen = (env.API_ORIGIN ?? '').replace(/\/+$/, '')
  if (!origen) return null
  const pedido = leerBarberia(request, `${origen}/api/v1/public/barberias/${slug}`).catch(() => null)
  // Si el back tarda más que el tope, el pedido termina igual y queda en la caché para el próximo.
  waitUntil(pedido)
  return pedido
}

async function leerBarberia(request, url) {
  const cache = globalThis.caches?.default
  const guardada = await cache?.match(url)
  if (guardada) return guardada.json()

  // Como en el proxy de /api: la IP real, para los límites del back.
  const ip = request.headers.get('CF-Connecting-IP')
  const respuesta = await fetch(url, {
    headers: { Accept: 'application/json', ...(ip && { 'X-Forwarded-For': ip }) },
  })
  if (respuesta.status !== 200) return null
  const { nombre, direccion } = await respuesta.json()
  if (typeof nombre !== 'string' || !nombre.trim()) return null

  const barberia = { nombre, direccion }
  await cache?.put(
    url,
    new Response(JSON.stringify(barberia), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${CACHE_SEGUNDOS}` },
    }),
  )
  return barberia
}

function etiquetas({ nombre, direccion }, slug) {
  const titulo = `${nombre.trim()} · Reservá tu turno`
  const lugar = typeof direccion === 'string' ? direccion.trim() : ''
  const descripcion =
    'Elegí día y hora en segundos, sin escribir por WhatsApp.' +
    (lugar && lugar.length <= DIRECCION_LARGO_MAX ? ` ${lugar}.` : '')
  const imagen = `${SITIO}/og-barberia.jpg`

  return [
    ['property', 'og:type', 'website'],
    ['property', 'og:url', `${SITIO}/${slug}`],
    ['property', 'og:title', titulo],
    ['property', 'og:description', descripcion],
    ['property', 'og:image', imagen],
    ['property', 'og:image:width', '1200'],
    ['property', 'og:image:height', '630'],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:image', imagen],
  ]
    .map(([atributo, clave, valor]) => `<meta ${atributo}="${clave}" content="${escapar(valor)}" />`)
    .join('\n')
}

const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

/** Para que el nombre o la dirección no puedan meter HTML. */
const escapar = (texto) => texto.replace(/[&<>"']/g, (c) => ENTIDADES[c])
