/**
 * Proxy de Cloudflare Pages: reenvía /api/* al back (env.API_ORIGIN) sin quitar el /api.
 *
 * Así front y back quedan en el mismo origen: la cookie de refresh es propia (anda en Safari/iOS) y no hace
 * falta CORS. Pasan tal cual el método, los headers, el body y la query, y vuelve la respuesta del back sin
 * tocar (status, headers, Set-Cookie). X-Forwarded-For se pisa con la IP real del cliente (CF-Connecting-IP).
 *
 * API_ORIGIN es una variable de entorno de Pages (ej. https://barberya-api-1.onrender.com), no se hardcodea.
 */
export async function onRequest({ request, env }) {
  const origen = (env.API_ORIGIN ?? '').replace(/\/+$/, '')
  if (!origen) {
    return problema(500, 'Error de configuración', 'Falta configurar API_ORIGIN en Cloudflare Pages.')
  }

  const url = new URL(request.url)
  const destino = origen + url.pathname + url.search

  const headers = new Headers(request.headers)
  headers.delete('host')
  const ip = request.headers.get('CF-Connecting-IP')
  if (ip) headers.set('X-Forwarded-For', ip)
  else headers.delete('X-Forwarded-For')

  const conBody = request.method !== 'GET' && request.method !== 'HEAD'

  try {
    return await fetch(destino, {
      method: request.method,
      headers,
      body: conBody ? request.body : undefined,
      redirect: 'manual',
    })
  } catch {
    return problema(
      502,
      'Sin conexión con el servidor',
      'No pudimos conectar con el servidor. Probá de nuevo.',
    )
  }
}

function problema(status, title, detail) {
  return new Response(JSON.stringify({ status, title, detail }), {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  })
}
