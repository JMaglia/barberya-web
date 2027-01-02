# BarberYA – front (barberya-web)

## Qué es

BarberYA es una app de turnos online para barberías en Argentina. Este repo es el front: una PWA instalable. Tiene dos lados:

- **Cliente**: ve la página de la barbería (`/:slug`), reserva y ve sus turnos (`/mis-turnos`).
- **Barbero** (rol `DUENO`): administra todo desde `/panel/...` (agenda, clientes, gastos, estadísticas, configuración y plan).

El backend está en otro repo (`barberya-api`, Spring Boot) y corre en `http://localhost:8080`. Swagger en `/swagger-ui.html` y la especificación en `/v3/api-docs`.

## Stack

React + TypeScript + Vite, PWA con vite-plugin-pwa, React Router (modo librería, `createBrowserRouter`), TanStack Query para los datos del servidor, react-hook-form + zod para formularios, Tailwind v4 (configurado desde el CSS), ESLint + Prettier, Vitest + Testing Library.

TypeScript queda en 6.0.x porque typescript-eslint todavía no soporta la 7.

## Estructura

- `src/api`: cliente HTTP (`client.ts`), refresh (`refresh.ts`), token (`tokenStore.ts`), errores (`errors.ts`) y tipos (`types.ts`).
- `src/auth`: `AuthProvider`, `useAuth`, `RequireAuth`, `RequireRol` y la pantalla `/entrar`.
- `src/components/ui`: componentes visuales genéricos.
- `src/features/cliente` y `src/features/barbero`: pantallas y lógica de cada lado.
- `src/routes`: router, layouts y slugs reservados.
- `src/styles`: CSS global y colores de la marca.

## Reglas del cliente de la API

- **Todo pedido pasa por `apiFetch` / `api.*`** (`src/api/client.ts`). No usar `fetch` directo.
- **El access token vive solo en memoria** (`tokenStore.ts`). Nunca en localStorage, sessionStorage ni cookies propias. Al recargar, se recupera con `POST /api/v1/auth/refresh` (cookie httpOnly).
- **Un solo refresh a la vez**: siempre con `refrescarToken()` (`refresh.ts`), nunca llamando al endpoint a mano. Hay un solo pedido en curso por pestaña y un Web Lock (`barberya-refresh`) entre pestañas. Si dos pestañas mandan la misma cookie, el backend lo toma como robo y corta **todas** las sesiones del usuario.
- Ante un 401 en un pedido con `auth: true` (el valor por defecto), el cliente refresca una vez y reintenta. Si el refresh falla, cierra la sesión. Los endpoints públicos y de auth van con `{ auth: false }`.
- **Errores**: siempre `ApiError` (`status`, `title`, `detail`, `codigo`, `errores`, `retryAfterSegundos`). Mostrar `detail` al usuario y marcar los campos con `errores` (`setError` de react-hook-form). En listas, las claves de `errores` vienen como `[i].campo`. `status` 0 significa sin conexión.
- **402**:
  - `SUSCRIPCION_VENCIDA`: el cliente llama al manejador que registra `RaizLayout` y manda a `/panel/plan`.
  - `RESERVAS_SUSPENDIDAS` (`error.esReservasSuspendidas`): mostrar `MENSAJE_RESERVAS_SUSPENDIDAS` ("Esta barbería no está tomando reservas online").
- **409**: decidir por `codigo` (ej. conflictos de turno), nunca leyendo el texto.
- **429**: mostrar `detail` y usar `retryAfterSegundos` (header Retry-After) para deshabilitar el reintento.
- **Login y onboarding**: el token que devuelven login, google, código y `POST /api/v1/barberias` se guarda con `login(token)` de `useAuth()`, que además recarga `/me`. Después de crear la barbería no se refresca: `BarberiaCreadaResponse.token` ya trae `barberiaId` y `rol`; se usa `login(respuesta.token)`.
- **Login del cliente** (`src/features/cliente/auth`): el cliente no tiene contraseña. Entra en `/ingresar?volver=<ruta>` con Google (`VITE_GOOGLE_CLIENT_ID`; si falta, el botón queda deshabilitado) o con un código de 6 dígitos por mail. Si le faltan nombre o celular (`perfilCompleto`), pasa por `/completar-perfil?volver=...` antes de volver. El login del barbero (mail y contraseña) es `/entrar`.
  - Para pantallas que necesitan un cliente listo para reservar: la ruta layout `RequireCliente` (`src/auth/RequireCliente.tsx`), o `useIrAIngresar()` para un botón como "Confirmar turno" (devuelve `false` y manda a ingresar o a completar el perfil, volviendo a la ruta actual). Lo elegido en la pantalla tiene que estar en la URL (query) para que sobreviva la vuelta.
  - Para armar links: `rutaIngresar(volver)`, `rutaCompletarPerfil(volver)` y `destinoTrasIngreso(me, volver)` (`src/auth/rutaDeVuelta.ts`). `volver` se valida siempre con `rutaDeVueltaSegura` (solo rutas internas).
- **Tipos**: escritos a mano en `src/api/types.ts`. Para generarlos desde `/v3/api-docs` con openapi-typescript, ver `src/api/README.md`.
- **Slugs reservados**: `src/routes/slugsReservados.ts` es una copia de `SlugsReservados.java`. Si se agrega una ruta pública de primer nivel, sumarla en los dos repos.
- **PWA**: el service worker solo precachea los assets de la app. Nada de `/api`: sin `runtimeCaching` para la API.
- **Versión nueva** (`src/lib/actualizacion.ts`): tras un deploy, la página abierta se recarga al pasar a otra pantalla, o una sola vez si falla un chunk (`ErrorDeRuta`). Toda recarga automática respeta el lock `barberya-refresh`, para no cortar un refresh.

## Convenciones

- **Idioma del código**:
  - En **español**, el dominio y lo nuestro: pantallas, hooks, funciones y variables (`AgendaPage`, `useTurnos`, `refrescarUsuario`, `barberiaId`). Coincide con los nombres de la API y no hace falta traducir.
  - En **inglés**, los componentes genéricos de `components/ui` (`Button`, `Input`, `Modal`) y los nombres que imponen las librerías o los patrones (`AuthProvider`, `ApiError`, `useQuery`, el sufijo `Page`).
- Componentes y tipos en PascalCase, un componente por archivo, hooks `useX`. Exports con nombre, sin `export default`.
- **Textos al usuario en español rioplatense**: vos, "Entrá", "Revisá los datos", "Probá de nuevo".
- Estilos con clases de Tailwind usando los tokens del diseño (ver **Diseño**). Antes de crear estilos, usar los componentes de `src/components/ui`. No poner colores sueltos: si falta uno, se agrega en `src/styles/index.css` (en los dos temas).
- Datos del servidor con TanStack Query. El estado del servidor no se guarda en `useState` ni en un contexto propio.
- Formularios con react-hook-form + zod.

## Diseño ("Grano dorado")

Se ve todo junto en la vitrina **`/dev/componentes`** (solo en `npm run dev`), con un selector de tema claro/oscuro.

- **Tokens** (`src/styles/index.css`, tema oscuro por defecto; claro con `prefers-color-scheme: light` o `<html data-tema="claro">`). Como clases: `bg-fondo`, `bg-superficie`, `bg-superficie-solida`, `text-texto`, `text-texto-suave` (párrafos), `text-apagado` (etiquetas y detalles), `border-borde`, `border-borde-fuerte`, `bg-neutro-bg`, `bg-oro`, `text-sobre-oro`, `text-oro-texto` (dorado como texto o ícono: logo e ítem activo de la barra), `bg-oro-sel-bg`, `text-disponible` / `bg-disponible-bg`, `text-aviso` / `bg-aviso-bg` (errores y avisos), `border-control-vacio`, `bg-linea-pendiente`, `bg-velo`.
- **Tipografía**: Inter para todo y Space Grotesk para títulos (`font-titulo`), self-hosted con @fontsource. Escala: `text-titulo-grande` (40px, portadas), `text-titulo` (28px), contenido 16px (default), `text-detalle` (13px apagado), `text-etiqueta` (11px mayúsculas, o el componente `Label`).
- **Radios**: tarjetas `rounded-tarjeta` (18px), botones y chips `rounded-full`, campos y swatches `rounded-swatch` (14px).
- **Reglas**:
  - El dorado es **solo** para el botón principal, lo seleccionado (incluido el ítem activo de la barra de abajo) y el logo (tijeras y "YA"). Nunca en precios, links, íconos ni etiquetas. Excepción, con cuentagotas: en **Mis turnos** también lo llevan la tarjeta principal (borde y etiqueta), cuánto falta para el próximo turno y "Repetir" en el historial, siempre con `text-oro-texto`.
  - La categoría de los gastos (Mis gastos) se muestra en dorado (`text-oro-texto`).
  - Jerarquía por contraste: `text-texto` para lo importante y `text-apagado` para lo secundario.
  - Todo redondo y plano: tarjetas con borde finito, sin sombras de color.
  - El foco se marca con el color del texto, no con dorado.
- **Componentes** (`src/components/ui`, importar desde `../components/ui`): `Button` (primary/secondary/ghost, `loading`), `buttonClassName` (para darle aspecto de botón a un `Link`), `TextField` (con `{...register('campo')}` y `error`; `multiline` para textarea), `Card` (`interactive`), `SelectableCardGroup` + `SelectableCard`, `Chip` + `SelectableChip` (horarios), `Avatar`, `Steps`, `Modal` (bottom sheet en celular), `ToastProvider` / `useToast()` (ya montado en `main.tsx`), `Spinner`, `EmptyState`, `Label`, `Caption`, `AppShell` (`variant="page"` en las pantallas del cliente) + `AppHeader` + `BottomNav` / `BottomNavItem`.
- **Compu** (`docs/diseno/cliente-web.md`): las pantallas del cliente y de acceso se adaptan desde `lg` (1024px). `RaizLayout` pone `EncabezadoCliente` en todo lo que no es del panel: las pantallas no llevan logo ni avatar propios. `AppShell variant="page"` llega a 1040px, `PantallaAcceso` recibe `enCompu` (`tarjeta` o `amplia`) y `CLASE_TARJETA_COMPU` (`src/lib/estilos.ts`) es la tarjeta centrada. Un solo árbol que se reacomoda con clases, sin montar dos veces algo con estado.
- **Panel en compu** (`docs/diseno/panel-web.md`, también desde `lg`): `PanelLayout` suma `MenuLateral` (248px), que reemplaza al encabezado, la barra de abajo y `MenuPanel`.
  - Las secciones de los tres menús salen de `src/features/barbero/secciones.ts`: ahí se agrega una nueva, y `seccionDe(pathname)` decide cuál se marca.
  - `AppShell variant="panel"` saca el tope de 480px y cada pantalla elige su ancho con `PantallaPanel ancho`: `ancho` (1120px), `medio` (760px) o `angosto` (640px, por defecto).
  - Primero clases `lg:`. `esCompu()` / `useEsCompu()` (`src/lib/compu.ts`) solo para lo que no sale con clases (pedidos, scroll, cerrar un modal). En los tests, `simularVentana()` (`src/test/ventana.ts`): jsdom no aplica media queries.
- **Íconos**: lucide-react, 20px y trazo 1.8 con `ICON_PROPS` (`<Calendar {...ICON_PROPS} aria-hidden />`). En color texto, nunca dorados (salvo los dos casos de arriba). En el panel del barbero van primero los del diseño, en `src/features/barbero/iconos.tsx`.

## Cómo trabajamos

- Cada cambio va en una rama propia con un PR, y lo revisa el otro (Joaquín o Manu). Nada directo a `main`.
- Antes de pedir revisión, tienen que pasar `npm run build`, `npm run lint` y `npm test`.
- Los cambios en el cliente de la API llevan tests (`src/api/client.test.ts`).
