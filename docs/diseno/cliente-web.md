# Cliente · versión compu

Referencia de diseño para las pantallas del cliente y de acceso en pantallas anchas. Capturas en `cliente-web/`
(datos inventados). Si una captura y este texto no coinciden, manda este texto.

## Reglas

- **El celular no cambia de estructura.** Todo lo de acá aparece desde `lg` (1024px), salvo donde se aclara. Por
  debajo sigue la columna de 480px.
- Mismos tokens, componentes y reglas del dorado (sección "Diseño" de `CLAUDE.md`). Funciona en tema oscuro y claro.
- Un solo árbol de componentes que se reacomoda con clases. No duplicar pantallas ni montar dos veces algo con
  estado (ej. el resumen de la reserva).
- El orden del DOM es el del celular, para que el teclado y los lectores de pantalla sigan un orden lógico.
- El panel del barbero (`PanelLayout`, `/panel/...`) no se toca: `AppShell` tiene que verse igual ahí.

## Encabezado único (`EncabezadoCliente`), en celular y compu

Reemplaza la barra general de `RaizLayout` y el logo de `EncabezadoMisTurnos`, en todas las rutas que no son del panel.

- Izquierda: tijera y "Barber YA". Lleva a `/panel` si es DUENO, a `/mis-turnos` si es cliente con sesión y a `/` si
  no hay sesión.
- Derecha con sesión: "Panel" (solo DUENO), "Mis turnos" (se oculta en `/mis-turnos`) y el avatar, siempre a
  `/mi-cuenta`. Sin sesión: botón secundario chico "Ingresar", oculto en las pantallas de acceso (`/entrar`,
  `/ingresar`, `/registro`, `/recuperar`, `/restablecer`, `/completar-perfil`).
- "Ingresar" lleva a `/entrar`, salvo en `/:slug` y `/:slug/reservar`: ahí va a `/ingresar?volver=<ruta actual con su
  query>`, para volver a la reserva con lo elegido.
- En `/completar-perfil` no van "Mis turnos" ni el avatar, porque vuelven a esa misma pantalla. "Panel" sigue si es
  DUENO.
- Celular: mismo ancho y márgenes que la columna de 480px. Desde `lg`: máximo 1040px de contenido, 24px de margen.
- Con esto sobran los `AvatarCliente` sueltos de cada pantalla.
- La tijera de fondo sigue en Mis turnos en el celular. Desde `lg`, grande (unos 300px) y tenue arriba a la derecha,
  detrás de todo, en todas las pantallas del cliente y de acceso. No tiene que generar scroll horizontal.

## Pantallas

1. **Elegir cómo entrar** (`1-acceso.png`, `ElegirAcceso`): título centrado y las dos opciones lado a lado, máximo
   720px, con el ícono arriba. En el celular, como hoy.
2. **Ingresar** (`2-ingresar.png`): desde `lg`, el contenido va en una tarjeta centrada de 466px con 32px de padding
   (400px útiles, que es el ancho máximo del botón de Google). La misma tarjeta para el paso del código, mail y
   contraseña, registro, recuperar, restablecer, completar perfil, turno confirmado y Mi cuenta.
3. **Mis turnos** (`3-misturnos.png`): saludo y título arriba, a todo el ancho (40px). Dos columnas (1.15 / 1): a la
   izquierda los próximos turnos (o "Sin turnos próximos") y el aviso de primera vez; a la derecha, barberías e
   historial. Si la derecha queda vacía (primer turno o cuenta nueva), una sola columna de 480px.
4. **La barbería** (`4-barberia.png`): a la izquierda los datos y "Sacar turno" (320px); a la derecha, tarjeta
   "Servicios" con nombre, descripción, duración y precio. Cada fila es un link a `/:slug/reservar?servicio=ID`. La
   tarjeta es solo desde `lg`. Sin servicios, no aparece.
5. **Reservar** (`5-reservar.png`):
   - Paso 1: servicios en dos columnas.
   - Paso 2: a la izquierda días y horarios; a la derecha (unos 340px) la tarjeta "Tu turno", `sticky`, con día y
     hora, barbería, servicio, precio, "Cambiar servicio" y "Confirmar turno". Es el mismo `PieConfirmar` del
     celular, que ahí sigue fijo abajo. Lleva el borde común (`border-borde`), no el dorado de la captura.
   - Los días son una grilla de 7 por renglón (hasta 14), sin scroll horizontal.
   - Se mantienen el botón de volver, los pasos y todos los avisos y errores que ya existen.

## Botón de Google

El recuadro blanco aparece porque la página usa `color-scheme: dark` y el iframe de Google no: Chrome le pinta un fondo
opaco. Se arregla con `color-scheme: light` en el contenedor del botón (`BotonGoogle`), en los dos temas. No cambia los
colores del botón, que los define `theme`.
