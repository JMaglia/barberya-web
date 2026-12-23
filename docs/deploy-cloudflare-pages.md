# Deploy en Cloudflare Pages

La web (`barberya-web`) se publica en Cloudflare Pages con el dominio `https://barberya.com.ar`. La API (`barberya-api`) corre en Render, en otro dominio.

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

| Variable                | Valor                                                                        |
| ----------------------- | ---------------------------------------------------------------------------- |
| `VITE_API_URL`          | URL https de la API, sin barra final. Ej. `https://api.barberya.com.ar`      |
| `VITE_GOOGLE_CLIENT_ID` | Client id de OAuth de Google. Vacía: el botón de Google queda deshabilitado. |

- Las `VITE_*` se fijan **al buildear**: si cambiás una, hay que hacer un redeploy (Deployments > Retry deployment).
- Son públicas: terminan en el JS. No pongas secretos.
- Si `VITE_API_URL` falta o no empieza con `https://`, el build de Pages falla a propósito (chequeo en `vite.config.ts`, solo corre con `CF_PAGES`).

## Rutas del SPA

`public/_redirects` tiene `/* /index.html 200`: las rutas como `/:slug` o `/panel/agenda` cargan la app al recargar en vez de dar 404. Los archivos que existen (`/assets/*`, `sw.js`, el manifest) se tienen que seguir sirviendo tal cual: verificalo después del primer deploy (ver abajo).

## Dominio

1. Custom domains > `barberya.com.ar`.
2. Elegí uno entre `www` y el dominio sin `www`, y redirigí el otro con una Redirect Rule (301). El origen que se configura en CORS y en Google tiene que ser exactamente ese.

## Checklist del backend (dominio distinto)

- **Cookie de refresh**: con la API en `*.onrender.com` la cookie es de terceros para `barberya.com.ar`. Necesita `SameSite=None; Secure`, y aun así Safari/iOS y el modo incógnito la bloquean, así que el usuario pierde la sesión al recargar. **Recomendado:** dominio propio en Render (`api.barberya.com.ar`). Así es el mismo sitio y alcanza con `SameSite=Lax; Secure; HttpOnly`.
- **CORS**: `Access-Control-Allow-Origin: https://barberya.com.ar` (exacto, sin `*`), `Access-Control-Allow-Credentials: true`, preflight `OPTIONS` con los headers `Authorization` y `Content-Type`, y los métodos GET, POST, PUT, PATCH y DELETE.
- **`Access-Control-Expose-Headers: Retry-After`**: sin esto, el front no puede leer el `Retry-After` de los 429 desde otro origen y usa la espera por defecto.
- **Google OAuth**: en Google Cloud > Credentials, agregá `https://barberya.com.ar` en "Authorized JavaScript origins". El backend valida el token con el mismo client id.

## Después del primer deploy

- Recargá `/panel/agenda` y `/<slug>`: tienen que cargar la app.
- Abrí un `/assets/*.js` directo: tiene que venir JS, no el HTML.
- Entrá, recargá y fijate que la sesión siga (el refresh con la cookie funciona entre dominios).
- Instalá la PWA desde el celular. Con el dominio nuevo se instala de cero.

## Cosas a tener en cuenta

- **Previews (`*.pages.dev`)**: no están en el CORS del backend ni reciben la cookie, así que el login no anda ahí. Sirven para ver pantallas, salvo que Preview apunte a una API de staging que los permita.
- **Pantallas del barbero en chunks aparte**: se cargan al entrar al panel. Si alguien deja una pestaña abierta durante un deploy y no tiene el service worker, puede fallar la carga de un chunk viejo. Se arregla recargando.
- **Render free** se duerme: el primer pedido después de un rato puede tardar unos 30 segundos.
