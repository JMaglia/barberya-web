# Diseño del panel del barbero (referencia para el código)

Sacado del canvas "Microapp Barbería – Pantallas mobile" (artboards GD-*, tema oscuro "Grano dorado").
Usalo como fuente de verdad visual del panel del barbero independiente. El claro (GL-*) es el mismo diseño con los tokens claros que ya existen.

> Regla del repo: no poner colores hex sueltos en las pantallas. Mapeá cada color a un token existente de Tailwind/`index.css`. Si falta alguno, se agrega como token (archivo compartido: avisar a Joaco).

---

## 1. Tokens (oscuro)

| Uso | Valor en el diseño |
|---|---|
| Fondo | `#0C0B0A` + dos degradados radiales (dorado arriba a la izquierda, coral arriba a la derecha, 12%) + textura de grano |
| Tarjeta | fondo `rgba(28,25,22,.74)`, borde 1px `rgba(243,227,195,.09)`, radio 18px |
| Texto | `#F5F1EA` |
| Texto apagado | `#A39A8F` |
| Dorado (botón principal y lo seleccionado) | `#EDB548` con texto `#1A1405`; sombra `inset 0 1px 0 rgba(255,255,255,.35), 0 4px 12px rgba(0,0,0,.3)` |
| Seleccionado (tarjeta) | borde 1.5px `#EDB548`, fondo `rgba(58,42,18,.55)`, anillo `0 0 0 3px rgba(237,181,72,.12)` |
| Crema (íconos en mosaico) | `#F3E3C3` |
| Mosaico de ícono | fondo `rgba(243,227,195,.08)` (también .10 / .14), radio 10–12px |
| Chip neutro | fondo `rgba(243,227,195,.08)`, texto `#F5F1EA`, 12px 600, radio pastilla |
| Verde (completado, pagado, nuevo, ingresos) | `#4ADE80`, fondo `rgba(74,222,128,.12)` |
| Aviso (cancelado, pendiente, gastos, eliminar) | texto `#F29A7E`, fuerte `#E2603B`, fondo `rgba(226,96,59,.16)` |
| Hueco libre | borde 1.5px punteado `#3A3E48`, sin fondo |
| Avatar del barbero (header) | fondo `#3A2A1C`, texto `#F5D9C8`, 38px |
| Avatar de cliente | fondo `rgba(243,227,195,.08)`, iniciales 11–12px 700, 30–36px |
| Etiqueta de sección (`.cap`) | 11px, 700, `letter-spacing .16em`, MAYÚSCULAS, apagado |
| Títulos | Space Grotesk 700, 22px (pantalla), números grandes 22–34px |
| Cuerpo | Inter 14px; secundario 12–13px apagado |

Dorado SOLO en: botón principal, día/horario seleccionado, chip "En curso", ítem activo de la barra de abajo, "YA" del logo.

---

## 2. Íconos (usar EXACTAMENTE estos trazos)

Todos: `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="1.8"`, `stroke-linecap="round"`, `stroke-linejoin="round"`. Tamaño 20px (en la barra de abajo 22px, en filas chicas 12–16px).
Armalos como componentes (por ejemplo `features/barbero/iconos.tsx`) en lugar de lucide, para que queden iguales al diseño.

| Nombre | Trazos (`<path d>` salvo que se indique) |
|---|---|
| menu | `M4 7h16M4 12h16M4 17h16` |
| logoTijeras (stroke `#EDB548`, ancho 2, 28px) | `<circle cx=6 cy=6 r=3/>` `<circle cx=6 cy=18 r=3/>` `M8.5 8.5L20 20M8.5 15.5L20 4` |
| campana | `M6 9a6 6 0 1112 0c0 6 3 7 3 7H3s3-1 3-7M10 20a2 2 0 004 0` + punto 8px `#E2603B` arriba a la derecha si hay avisos |
| inicio | `M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z` |
| agenda | `<rect x=3 y=5 width=18 height=16 rx=2/>` `M3 10h18M8 3v4M16 3v4` |
| clientes | `<circle cx=9 cy=8 r=3.5/>` `M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5` `<circle cx=17 cy=9 r=2.8/>` `M17 14.5c2.5 0 4 1.6 4.8 4.5` |
| estadisticas | `M5 20V12M10 20V6M15 20v-9M20 20V9` |
| ajustes | `M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1` `<circle cx=15 cy=6 r=2/>` `<circle cx=9 cy=12 r=2/>` `<circle cx=17 cy=18 r=2/>` |
| ingresos (moneda $) | `<circle cx=12 cy=12 r=9.5/>` `M14.6 9.3c-.4-1-1.4-1.6-2.6-1.6-1.5 0-2.6.8-2.6 2s1 1.7 2.7 2.1 2.7.9 2.7 2.2-1.2 2-2.7 2c-1.3 0-2.3-.6-2.7-1.7M12 6v1.6M12 16.4V18` |
| cortes | `<circle cx=5.5 cy=5.5 r=2.3/>` `<circle cx=18.5 cy=5.5 r=2.3/>` `<circle cx=5.5 cy=18.5 r=2.3/>` `<circle cx=18.5 cy=18.5 r=2.3/>` `M7.2 7.2l9.6 9.6M16.8 7.2l-9.6 9.6` |
| turnosPendientes | `M20 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v11a2 2 0 002 2h5M8 3v4M16 3v4M4 10h16` `<circle cx=17 cy=17 r=4/>` `M17 15v2l1.2 1` |
| nuevoTurno | `<rect x=3 y=5 width=18 height=16 rx=2/>` `M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5` |
| llegoSinTurno | igual que logoTijeras pero con `currentColor` y ancho 1.8 |
| reloj | `<circle cx=12 cy=12 r=9/>` `M12 7v5l3 2` |
| mas | `M12 5v14M5 12h14` |
| masCirculo | `<circle cx=12 cy=12 r=9/>` `M12 8v8M8 12h8` |
| chevronDerecha | `M9 6l6 6-6 6` |
| chevronIzquierda | `M15 18l-6-6 6-6` (volver: `M15 6l-6 6 6 6`) |
| chevronAbajo | `M6 9l6 6 6-6` |
| buscar | `<circle cx=11 cy=11 r=7/>` `M20 20l-4-4` |
| estrella | `M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z` |
| nuevoCliente | `<circle cx=10 cy=8 r=3.5/>` `M3.5 20c.8-3.6 3.2-5.5 6.5-5.5 1.4 0 2.6.3 3.6.9M18 12v6M15 15h6` |
| editar | `M4 20h4L19 9l-4-4L4 16z` |
| whatsapp | `M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-3.7-.9z` |
| eliminar | `M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13` |
| gastos (monedas) | `M5 7c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3zM5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5` |
| evolucion | `M4 18l5-6 4 3 7-9` |
| check | `M5 12.5l4.5 4.5L19 7.5` |
| checkCirculo | `<circle cx=12 cy=12 r=9/>` `M8 12.5l3 3 5-6` |
| cancelado | `<circle cx=12 cy=12 r=9/>` `M9 9l6 6M15 9l-6 6` |
| documento (concepto) | `M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5M9 13h6M9 17h6` |
| billete (monto) | `<rect x=3 y=6 width=18 height=12 rx=2/>` `<circle cx=12 cy=12 r=2.5/>` |
| enlace | `M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1` |

---

## 3. Estructura común del panel (celular, 390px)

**Header** (padding 18px 14px 6px, fila con espacio entre):
- Izquierda: botón 44×44 con `menu` 24px, que abre el menú lateral.
- Centro: `logoTijeras` 28px + "Barber **YA**" (Space Grotesk 22/700, "YA" dorado) y debajo "Barbero" 11px apagado. Lleva a Inicio.
- Derecha: avatar 38px con iniciales del barbero, que abre el mismo menú. La `campana` no va hasta que haya avisos.

**Barra de abajo** (fija, 5 ítems, `justify-content: space-around`):
- Fondo `rgba(12,11,10,.85)` + `backdrop-filter: blur(8px)`, borde superior `rgba(243,227,195,.08)`, padding `6px 4px 18px` (respetar safe-area abajo).
- Cada ítem: ícono 22px + texto 11px/600, columna, mínimo 62×48px. Apagado `#A39A8F`; activo en dorado `#EDB548`.
- Ítems: Inicio (`inicio`) · Agenda (`agenda`) · Clientes (`clientes`) · Estadísticas (`estadisticas`) · Ajustes (`ajustes`).
- Gastos y Plan se entran desde Ajustes y desde Estadísticas (no van en la barra).

En escritorio (pantalla ancha) puede quedar el mismo layout centrado a ~480px, o el header con la barra; lo importante es que en celular sea así.

Pantallas internas (detalle, nuevo, ficha): header propio con botón volver redondo 44px (borde `rgba(243,227,195,.14)`, ícono `chevronIzquierda`), título 22px y subtítulo 12px apagado debajo; sin barra de abajo.

---

## 4. Pantallas

### Inicio (E2)
- "Hoy" (22/700) a la izquierda y la fecha larga ("Jueves 23 de octubre", 13px apagado) a la DERECHA, en la misma fila.
- UNA tarjeta (padding 18, gap 14) con:
  - Fila: mosaico 48px verde (`ingresos`, fondo verde .12, ícono verde) + "Ingresos del día" (13px apagado) y el monto 34px/700. Toda la fila lleva a Estadísticas.
  - Debajo, grilla de 2 mini tarjetas (fondo `rgba(243,227,195,.06)`, radio 12, padding 10/12): mosaico 36px + número 22px/700 en la misma fila, y abajo la etiqueta 12px apagada. "Cortes realizados" (`cortes`, mosaico .10) y "Turnos pendientes" (`turnosPendientes`, mosaico .14). Llevan a la Agenda.
- "PRÓXIMOS TURNOS" (`.cap`) y a la derecha "Ver agenda" + `chevronDerecha` 16px.
- UNA tarjeta con las filas separadas por borde superior (min-height 52): hora (Space Grotesk 15/700, 44px de ancho) · avatar 36px · nombre 14/600 y servicio 12px apagado · chip · `chevronDerecha` 16px apagado. Chip "En curso" dorado (fondo `#EDB548`, texto `#1A1405`) en el turno que está ocurriendo; "Próximo" (neutro) en TODOS los demás.
- Abajo, dos botones de 56px en grilla de 2: "Llegó sin turno" (borde, ícono `llegoSinTurno`) y "Nuevo turno" (dorado, ícono `nuevoTurno`).

### Agenda (B2)
- Título "Agenda" (22/700), solo.
- Fila arriba de la tira: botón redondo `chevronIzquierda` (semana anterior; 40px, fondo tarjeta, borde .14) · rango de la semana ("21 – 27 dic", 15/600) · botón redondo `chevronDerecha` (semana siguiente). La tira también cambia de semana deslizando con el dedo.
- Chip "Hoy" (neutro) a la derecha de Día/Semana, solo si lo que se ve no es lo de hoy.
- Tira de la semana: grilla de 7 botones (min-height 56, radio 18, fondo tarjeta): día abreviado 11px apagado arriba y número 16/700 abajo. El día elegido: fondo dorado, texto `#1A1405`.
- Lista (gap 8): cada fila tiene la hora a la izquierda (40px, Space Grotesk 14/700) y:
  - Turno: tarjeta (min-height 56, radio 18) con barra vertical de 3px a la izquierda de color según estado (verde completado, dorado en curso, apagado `#A39A8F` próximo/confirmado, coral cancelado), avatar 32px, nombre 14/600 y debajo `reloj` 12px + "Servicio · 30 min" (duración, no precio), y a la derecha el chip: "Completado" (verde) + debajo "Sin cobrar" 11px coral si corresponde; "En curso" (dorado); "Próximo" (neutro); "Cancelado" (coral, tarjeta con opacidad .8).
  - Hueco libre: hora en apagado 600 y caja punteada (min-height 48, radio 18) con "Libre · 1 h" / "Libre · 45 min" (duración, no rango; los de menos de 15 min no se muestran) y el ícono `mas` a la derecha; tocarlo abre Cargar turno con ese horario.
- Abajo, botón dorado "Nuevo turno" (56px, ícono `nuevoTurno`).
- Mantener lo que ya decidimos en el código: selector Día/Semana, "Ver cancelados" y "Llegó sin turno" (pueden ir arriba de la lista, con el estilo del diseño).

### Clientes (B6)
- "Mis clientes" (22/700) + botón dorado chico "Nuevo cliente" (`nuevoCliente` 18px, 44px de alto) en la misma fila.
- Buscador pastilla (50px, ícono `buscar` a la izquierda dentro).
- Tarjetas de resumen (hoy solo "Clientes totales": mosaico 34px con `clientes`, número 22/700, etiqueta 12px).
- "TODOS LOS CLIENTES" (`.cap`).
- UNA tarjeta con filas separadas (min-height 60): avatar 36px, nombre 14/600, "10 visitas · hoy" 12px apagado, `chevronDerecha` 16px.

### Ficha del cliente (B9)
- Header interno: volver, "Ficha del cliente" / "Todo sobre Lucas", y botón "Editar" (`editar`, pastilla con borde) a la derecha.
- Tarjeta: avatar 56px, nombre 20/700, teléfono y "10 visitas · desde octubre 2025"; abajo grilla de 2: "WhatsApp" (borde, `whatsapp`) y "Reservar turno" (dorado, `agenda`).
- Tarjeta de 3 datos en fila separados por borde: CORTES · GASTÓ · ÚLTIMO (`.cap` + número 22/700).
- Tarjeta "PRÓXIMO TURNO" con mosaico `agenda` y `chevronDerecha`.
- Tarjeta "NOTAS DEL CLIENTE".
- Tarjeta "ÚLTIMOS CORTES" + "Ver historial": 3 chips (fondo .05, radio 12) con fecha 13/700 y servicio 11px.
- "Eliminar cliente" en coral con `eliminar`.

### Historial (B8)
- Arriba 2 tarjetas: CORTES y TOTAL GASTADO (número 24/700).
- Año (`.cap`) y UNA tarjeta por año con filas (min-height 68): mosaico fecha 44×48 (día Space Grotesk 18 + mes 10px .1em apagado), servicio 15/600 y duración 12px, precio 16/700, `chevronDerecha`.

### Estadísticas (D1)
- "Estadísticas" + selector de mes en pastilla (`agenda` 18px + "Octubre" + `chevronAbajo`).
- Tarjeta "Ganancia neta" (ícono `estadisticas` 16px + texto 13px apagado), monto 34px y variación con triángulo (verde sube / coral baja). Debajo 3 minis (fondo .06, radio 12): Ingresos (`ingresos` verde), Gastos (`gastos` coral, lleva a Gastos), Cortes (`cortes` crema), cada uno con número 17/700 y variación. Texto "Variación respecto del mes anterior".
- Tarjetas con título `.cap` + ícono: EVOLUCIÓN DE INGRESOS (`evolucion`, línea dorada con área degradada, punto en el mejor día y etiqueta "$44.000 · 20 Oct"; la línea termina en el día de hoy), GASTOS DEL MES (`gastos`, barra fijos crema / variables gris, columnas Fijos y Variables, ✓ verde pagado / `reloj` coral pendiente, mensaje verde de gastos cubiertos), SERVICIOS MÁS PEDIDOS (`cortes`, barras horizontales crema), DÍAS CON MÁS TURNOS (`reloj`, columnas; la mayor en crema `#F3E3C3`, el resto `#6F665C`; si hay empate se resaltan todas las mayores), TURNOS CANCELADOS (`cancelado`, número 26/700 + variación, "y N no vinieron sin avisar", mini columnas de 3 meses con la actual en coral).

### Mis gastos (D2), Nuevo gasto (D2b), Gasto registrado (D3)
- Header interno con volver. Tarjeta "TOTAL DE GASTOS" (monto 34px) con selector de período en pastilla (`agenda` 16px + "Hoy" + `chevronAbajo`).
- Botón dorado "Registrar gasto" (`masCirculo`).
- Dos pestañas grandes (min-height 56, radio 18): "Gastos variables" / "Gastos fijos" con subtítulo 11px; la elegida con estilo seleccionado.
- Grupo por día: `.cap` "HOY, 23 OCT" + total del día a la derecha; UNA tarjeta con filas (min-height 68): mosaico 40px crema, concepto 15/600, categoría 12px, monto 16/700, `chevronDerecha` 18px `#6F665C`.
- Si el total del período es mayor a 0 pero no hay variables, el vacío dice "No hay gastos variables en este período" (no "Todavía no cargaste gastos").
- Nuevo gasto: campos en pastilla (52px) con ícono a la izquierda (`documento` concepto, `billete` monto, `agenda` fecha), etiqueta 14/600 arriba y "Obligatorio" 11px coral / "Opcional" apagado a la derecha; botón "Guardar gasto" (`checkCirculo`) fijo abajo.
- Registrado: círculo 88px verde con `check`, "Gasto registrado" 30/700, tarjeta resumen, botones "Registrar otro gasto" (dorado, `masCirculo`) y "Volver a mis gastos" (borde, `chevronIzquierda`).
