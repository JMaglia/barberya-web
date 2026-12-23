# Deploy en Cloudflare Pages

La web (`barberya-web`) se publica en Cloudflare Pages con el dominio `https://barberya.com.ar`. La API (`barberya-api`) corre en Render (`https://barberya-api-1.onrender.com`), pero el navegador no le habla directo: Pages la sirve en `/api/*` mediante una Function que hace de proxy (ver [Proxy de la API](#proxy-de-la-api)). Así front y back quedan en el **mismo origen**.

## Configuración del proyecto en Pages

Workers & Pages > Create > Pages > Connect to Git > este repo.

| Campo                  | Valor               |
| ---------------------- | ------------------- |
| Production branch      | `main`              |
| Framework preset       | `Vite` (o `None`)   |
| Build command          | `npm run build`     |
| Build output directory | `dist`              |
| Root directory         | `/` (raíz del repo) |

**Node**: Pages toma la versión de `.nvmrc` (22). Si alguna vez no la toma, agregá la variable `NODE_VERSION=22`.

## Variables de entorno

Settings > Variables and Secrets. Cargalas en **Production** y en **Preview**.

| Variable                | Valor                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| `API_ORIGIN`            | Origen del back, sin barra final y sin `/api`. Ej. `https://barberya-api-1.onrender.com`. La usa la Function. |
| `VITE_API_URL`          | **Vacía** (o sin cargar): los pedidos van a `/api` del mismo sitio y los reenvía el proxy.                    |
| `VITE_GOOGLE_CLIENT_ID` | Client id de OAuth de Google. Vacía: el botón de Google queda deshabilitado.                                  |

- `API_ORIGIN` no es `VITE_*`: no termina en el JS, la lee la Function en el servidor. Como toda variable de Pages, un cambio se aplica en el próximo deploy (Deployments > Retry deployment). Si falta, `/api/*` responde 500 con "Falta configurar API_ORIGIN".
- Las `VITE_*` se fijan **al buildear**: si cambiás una, hay que hacer un redeploy (Deployments > Retry deployment).
- Las `VITE_*` son públicas: terminan en el JS. No pongas secretos.
- Si `VITE_API_URL` tiene un valor que no empieza con `https://`, el build de Pages falla a propósito (chequeo en `vite.config.ts`, solo corre con `CF_PAGES`). Vacía está bien.

## Proxy de la API

`functions/api/[[path]].js` atiende todo `/api/*`:

- Reenvía a `API_ORIGIN` + la ruta completa **con** el `/api` y la query (`/api/v1/me?x=1` → `https://barberya-api-1.onrender.com/api/v1/me?x=1`).
- Pasan el método, los headers y el body tal cual. `X-Forwarded-For` se **pisa** con `CF-Connecting-IP` (la IP real del cliente), así que no se puede falsificar desde el navegador.
- La respuesta del back vuelve sin tocar: status, headers y `Set-Cookie`. Las redirecciones del back también llegan tal cual, porque la Function no las sigue.
- Si el back no responde, devuelve 502 con un ProblemDetail ("No pudimos conectar con el servidor. Probá de nuevo.").
- `public/_redirects` no la afecta: Pages no aplica `_redirects` a las rutas que atiende una Function.
- El service worker no la intercepta: no hay `runtimeCaching` para `/api` y `navigateFallbackDenylist` excluye `/api/` (en `vite.config.ts`).
- Render free se duerme, así que el primer pedido puede tardar ~30 s. La Function espera.

## Rutas del SPA

`public/_redirects` tiene `/* /index.html 200`: las rutas como `/:slug` o `/panel/agenda` cargan la app al recargar en vez de dar 404. Los archivos que existen (`/assets/*`, `sw.js`, el manifest) se tienen que seguir sirviendo tal cual: verificalo después del primer deploy (ver abajo).

## Dominio

1. Custom domains > `barberya.com.ar`.
2. Elegí uno entre `www` y el dominio sin `www`, y redirigí el otro con una Redirect Rule (301). El origen que se configura en Google tiene que ser exactamente ese.

## Checklist del backend (detrás del proxy)

- **Confiar en `X-Forwarded-For`**: la IP real del cliente llega en `X-Forwarded-For` (rate limit de login y de códigos, logs). Sin esto, el back ve la IP de Cloudflare y todos los usuarios comparten el mismo límite. En Spring: `server.forward-headers-strategy=native` (o `framework`), o el filtro propio que lea el header. Tomá el **primer** valor de la lista, porque Render puede agregar más IPs detrás.
  - Ojo: el back sigue expuesto directo en `onrender.com`, y ahí cualquiera puede mandar un `X-Forwarded-For` inventado. Para cerrarlo, el back podría aceptar solo pedidos con un header secreto que ponga el proxy. Queda pendiente.
- **Cookie de refresh**: con el proxy es del mismo sitio (`barberya.com.ar`). Alcanza con `HttpOnly; Secure; SameSite=Lax` (o `Strict`), **sin `Domain`**: si viene con `Domain=onrender.com` el navegador la descarta. `Path` puede ser `/api` o más específico.
- **CORS**: el front ya no lo necesita (mismo origen). Tampoco hace falta `Access-Control-Expose-Headers: Retry-After`, porque el front lee el `Retry-After` directo.
- **Google OAuth**: en Google Cloud > Credentials, agregá `https://barberya.com.ar` en "Authorized JavaScript origins". El backend valida el token con el mismo client id.

## Después del primer deploy

- Recargá `/panel/agenda` y `/<slug>`: tienen que cargar la app.
- Abrí un `/assets/*.js` directo: tiene que venir JS, no el HTML.
- Abrí `https://barberya.com.ar/api/v1/...` (algún endpoint público): tiene que venir la respuesta del back (JSON), no el `index.html`.
- Entrá, recargá y fijate que la sesión siga. Probalo **en un iPhone** (Safari): es lo que arregla el proxy.
- Instalá la PWA desde el celular. Con el dominio nuevo se instala de cero.

## Cosas a tener en cuenta

- **Previews (`*.pages.dev`)**: también tienen la Function, con el `API_ORIGIN` de Preview. El login por código anda si ese back acepta el pedido. Google no anda, salvo que se agregue el origen `*.pages.dev` en Google Cloud. Si Preview apunta al back de producción, los datos son los reales.
- **Pantallas del barbero en chunks aparte**: se cargan al entrar al panel. Si alguien deja una pestaña abierta durante un deploy y no tiene el service worker, puede fallar la carga de un chunk viejo. Se arregla recargando.
- **Render free** se duerme: el primer pedido después de un rato puede tardar unos 30 segundos.
