# Textos legales

`textos-legales.md` es lo que se publica en `/terminos` y `/privacidad`: se edita ahí, se deploya y cambia la página. No escribir notas internas en ese archivo, porque viaja entero a la web. Van acá.

**Los textos son provisorios: falta la revisión de un abogado.**

## Para editarlo

- Cambiar también la línea "Última actualización", que se muestra en las dos páginas.
- No cambiar los títulos `##`: cada página busca su parte por ese título (`src/features/legales`).
- Formato soportado: `###`, párrafos, listas con `-` o números, tablas, citas con `>` y `**negrita**`. Cada párrafo e ítem va en un solo renglón.

## Pendientes

- El Botón de baja y el Botón de arrepentimiento todavía no existen (van con Mercado Pago).
- El borrado de datos a los 90 días de la baja se hace a mano.
- Cancelación: cada barbería elige su plazo (`cancelarHastaHoras`, de 0 a 168 horas). El texto dice 24 porque es el valor por defecto del back: si cambia, actualizarlo.
