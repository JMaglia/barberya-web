# barberya-web

Front de **BarberYA**: turnos online para barberías en Argentina. Es una PWA instalable hecha con React, TypeScript y Vite. La API está en otro repo (`barberya-api`, Spring Boot).

## Requisitos

- Node 22 o más nuevo (`.nvmrc`).
- El backend `barberya-api` corriendo en `http://localhost:8080`. Swagger está en `/swagger-ui.html`.

## Cómo correrlo

```sh
npm install
npm run dev        # http://localhost:5173, con el backend levantado
```

En desarrollo, Vite manda todo lo que empieza con `/api` a `http://localhost:8080` (proxy). Así el front y la API quedan en el mismo origen y la cookie del refresh viaja sin problemas de CORS.

Para probar de punta a punta, entrá a `/entrar` con un usuario del backend: se muestran los datos de `/me`. En desarrollo aparece además el botón "Probar refresh", que fuerza un 401 y verifica que el refresh y el reintento funcionen.

Para ver todos los componentes del diseño y sus estados, entrá a [`/dev/componentes`](http://localhost:5173/dev/componentes) (solo en desarrollo). Ahí podés cambiar entre el tema claro y el oscuro. Los tokens, las reglas y la lista de componentes están en la sección "Diseño" de [CLAUDE.md](CLAUDE.md).

> La cookie del refresh es `Secure`. Chrome y Firefox la aceptan en `http://localhost`; Safari no, así que para desarrollar usá Chrome o Firefox.

## Variables de entorno

Copiá `.env.example` a `.env.local` si necesitás cambiar algo. Las `VITE_*` se fijan al buildear y quedan públicas en el JS.

| Variable                | Para qué                                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `VITE_API_URL`          | Base de la API. Vacía significa mismo origen (en desarrollo, el proxy). En producción (Cloudflare Pages) va vacía: `/api` pasa por el proxy (ver `docs/deploy-cloudflare-pages.md`). |
| `VITE_GOOGLE_CLIENT_ID` | Client id de OAuth de Google para "Continuar con Google" en `/ingresar`. Vacía: el botón aparece deshabilitado y se entra con el código por mail.                                    |

## Deploy

La web va en Cloudflare Pages (`https://barberya.com.ar`). Configuración, variables y checklist del backend en [docs/deploy-cloudflare-pages.md](docs/deploy-cloudflare-pages.md).

## Scripts

| Script            | Qué hace                                              |
| ----------------- | ----------------------------------------------------- |
| `npm run dev`     | Servidor de desarrollo con el proxy a la API.         |
| `npm run build`   | Chequeo de tipos y build de producción (con PWA).     |
| `npm run preview` | Sirve el build para probarlo (y probar la PWA).       |
| `npm run lint`    | ESLint.                                               |
| `npm run format`  | Formatea con Prettier (`format:check` solo verifica). |
| `npm test`        | Tests con Vitest (`test:watch` en modo watch).        |

## Estructura

```
src/
  api/             cliente HTTP (token, refresh, ApiError) y tipos de la API
  auth/            AuthProvider, useAuth, rutas protegidas, pantalla /entrar
  components/ui/   componentes del diseño (Button, Card, Modal…), ver /dev/componentes
  features/
    cliente/       pantallas del cliente (inicio, barbería, mis turnos, login con código o Google)
    barbero/       pantallas del panel del barbero (/panel/...)
    dev/           vitrina de componentes (solo en desarrollo)
  routes/          router, layouts y slugs reservados
  styles/          CSS global y tokens del diseño (variables CSS conectadas a Tailwind)
  test/            setup de Vitest
```

Las reglas del proyecto (cliente de la API, convenciones, cómo trabajamos) están en [CLAUDE.md](CLAUDE.md).
