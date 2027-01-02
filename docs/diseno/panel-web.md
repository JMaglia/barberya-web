# Panel del barbero · versión compu

Referencia de diseño del panel en pantallas anchas. Capturas en `panel-web/` (datos inventados). Si una captura y este
texto no coinciden, manda este texto. El celular sigue en `panel-barbero.md`.

## Reglas

- **El celular no cambia.** Todo lo de acá aparece desde `lg` (1024px).
- Mismos tokens, componentes, íconos (`iconos.tsx`) y reglas del dorado. Tema oscuro y claro.
- Un solo árbol que se reacomoda con clases. Nada con estado se monta dos veces. Los textos y números tampoco se
  repiten (rompen los tests, porque jsdom no aplica media queries); un link sin estado sí puede repetirse si no hay
  otra forma.
- Solo datos que la API ya da. Sin cambios en el back.
- `/panel/crear-barberia` y `/barberia-creada` no cambian.

## Estructura

- **Menú lateral fijo** (248px, alto completo, con scroll propio si no entra) en **todas** las pantallas del panel,
  también las internas. Reemplaza a `BottomNav`, `EncabezadoPanel` y el botón de `MenuPanel`, que desde `lg` no se ven.
  - Logo (a `/panel`).
  - Inicio, Agenda, Clientes, Estadísticas.
  - "Mi negocio": Gastos, Proveedores, Servicios y precios, Horarios, Plan y pagos, Subir historia con turnos.
  - Abajo: Ajustes, y el nombre del barbero con el de la barbería.
  - El ítem activo va en `text-oro-texto` con fondo neutro y `aria-current="page"`. Las pantallas internas marcan su
    sección (la ficha de un cliente marca Clientes; las de `/panel/configuracion`, Ajustes, salvo Proveedores).
  - Con la ventana baja (hasta 720px de alto) se achican los espacios y los ítems (40px) para que entre completo, por
    ejemplo en una notebook. Más baja todavía, scrollea con una barra fina.
  - El nombre de la barbería sale de `useBarberia`. En compu la pide, así aparece en todas las pantallas; en el celular,
    donde el menú no se ve, solo mira lo que ya está cargado y no suma pedidos. Reacciona si cambia el ancho.
  - Excepción: en `/panel/plan` y `/panel/plan/elegir` la pide recién cuando se sabe que la suscripción está vigente.
    Vencida, ese pedido responde 402 y manda a Mi plan: no se podría elegir un plan. Queda solo el nombre del barbero.
- **Si se agranda la ventana con `MenuPanel` abierto**, se cierra y se libera el scroll de la página.
- **Contenido:** 36px de margen a los costados. Ancho máximo según la pantalla:
  - 1120px: Inicio, Agenda, Clientes, Estadísticas, Gastos, Horarios.
  - 760px: Ajustes, Elegir plan, Mi plan (640px si la suscripción está vencida).
  - 640px: formularios, ficha e historial del cliente, servicios, bloqueos, reglas, proveedores, categorías,
    compartir.
- Títulos de 32px. Las internas mantienen "Volver".

## Pantallas

1. **Inicio** (`1-inicio.png`): "Hoy" con la fecha debajo; arriba a la derecha, "Llegó sin turno" y "Nuevo turno". Fila
   con ingresos del día, cortes y pendientes. Abajo, dos columnas: próximos turnos (ancha) y, al costado, el link de
   reservas (`TarjetaLink`) y el aviso de prueba (`AvisoPrueba`, con sus textos de hoy). El link en Inicio es solo
   desde `lg`.
2. **Agenda, día** (`2-agendadia.png`): a la izquierda (320px, fija al bajar), el calendario del mes, Día / Semana / Hoy
   y "Ver cancelados". El calendario es la tira de días en grilla de lunes a domingo, con sus iniciales y el día 1 en la
   columna que toca. A la derecha, los turnos, huecos y bloqueos, como hoy. Los dos botones, arriba a la derecha.
3. **Agenda, semana** (`3-agendasemana.png`): siete columnas con todos los turnos: hora, cliente, servicio y la barra de
   color del estado. Tocar un turno abre el detalle; tocar el número del día va a ese día. Un día bloqueado entero dice
   "Bloqueado" y uno sin horario, "Cerrado"; los bloqueos de unas horas se muestran en su lugar. Las flechas pasan de a
   una semana. En el celular, la semana sigue como hoy.
4. **Clientes** (`4-clientes.png`): buscador de 420px y lista en columnas: cliente, visitas, última visita. La fila
   entera es el link. En la búsqueda, que solo trae nombre y celular, las columnas son esas dos.
5. **Estadísticas** (`5-estadisticas.png`): fila de cuatro números (ganancia, ingresos, gastos, cortes) con su variación.
   Después, evolución de ingresos (2/3) y gastos del mes (1/3); abajo, servicios, días con más turnos y cancelados, en
   tres columnas. Los bloques mantienen el contenido actual, incluidas las listas de fijos y variables.
6. **Ajustes:** tarjetas en dos columnas, con la lista de accesos a la derecha.
7. **Elegir plan:** los planes lado a lado.

   La opción de Apariencia que sigue al dispositivo se llama "Automático", también en el celular.

8. **Gastos** (sin captura): el total del período con su desglose (variables y fijos pagados) y, en vez de las pestañas,
   dos columnas con su total, el alta y la lista. Los fijos son siempre los del mes actual, no siguen al período. Cada
   fila lleva el ícono de la categoría y su nombre en `text-oro-texto`; sin categoría, "Otro". La de los fijos sale del
   concepto (`categoriasGasto.ts`), porque el back no la guarda.
9. **Horarios** (sin captura): una fila por día con el interruptor, la barra de 8 a 22 y las franjas como pastillas.
   "Copiar lunes a toda la semana" cambia los demás días abiertos, sin guardar. Abajo, el resumen de la semana.
10. **Mi plan** (sin captura, también en el celular): Básico y Pro para comparar, con "Tu plan" en el actual y en gris lo
    que no incluye. Los botones llevan a Elegir plan con ese plan marcado (`?plan=`).

Gastos y Horarios son la excepción a "un solo árbol": la versión de compu se elige con `useEsCompu()` y nunca están las
dos montadas. El formulario y el modal quedan afuera, así al cambiar el ancho no se pierde lo que se está editando.

## Diferencias con las capturas

Decididas al implementarlo:

- **Contenido alineado a la izquierda**, junto al menú, también en pantallas muy anchas: centrado, el título saltaría
  de lugar entre pantallas de distinto ancho.
- **Hoy en la semana** va con fondo neutro, no dorado: no es algo elegido.
- **Sin subtítulos que repitan datos** de la pantalla ("Comparado con noviembre", "48 clientes", "Del 28 de diciembre al
  3 de enero"). En la semana, el total de turnos va debajo del rango, entre las flechas.
- **Se mantiene lo del celular:** la evolución de ingresos en dorado con su etiqueta, los chips "Próximo" (no
  "Confirmado") y los huecos libres con "+" (no "Cargar turno").
- **Aviso de prueba:** aparece cuando faltan 3 días o menos, como hoy; la captura lo muestra con 9.
- **Domingos del calendario:** no se apagan.
- **"Ver cancelados":** en la semana queda a la derecha de Día / Semana, siguiendo el orden de Tab.
- **"Cancelado" y "No vino"** van escritos en la semana, además del color, y los cancelados se ven atenuados.
- **Nombres largos en la semana:** hasta dos renglones y después puntos suspensivos; el servicio baja de renglón.
- **Orden de Tab:** "Llegó sin turno" y "Nuevo turno" se ven arriba, pero con Tab se llega al final, como en el celular.
- **Cerrar sesión** no está en el menú lateral: se hace desde Ajustes.
