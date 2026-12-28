/** Link de texto (no botón): color texto, nunca dorado; el foco con el color del texto. */
export const linkTexto =
  'font-semibold text-texto underline-offset-4 hover:underline ' +
  'focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto'

/** Fila-link de una lista dentro de una Card (Ajustes, accesos): ancho completo, hover suave y foco adentro. */
export const claseFila =
  'flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left transition hover:bg-neutro-bg ' +
  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-texto'

/**
 * Tarjeta centrada de las pantallas de acceso, el turno confirmado y Mi cuenta, solo en compu (en el celular no cambia
 * nada). 466px con borde y 32px de padding: 400px útiles, el máximo del botón de Google.
 */
export const CLASE_TARJETA_COMPU =
  'lg:mx-auto lg:my-7 lg:w-full lg:max-w-[466px] lg:flex-none ' +
  'lg:rounded-tarjeta lg:border lg:border-borde lg:bg-superficie lg:p-8'

/** Ancho máximo de las pantallas del panel en compu. En el celular no cambia nada. */
export const ANCHO_PANEL = {
  ancho: 'lg:max-w-[1120px]',
  medio: 'lg:max-w-[760px]',
  angosto: 'lg:max-w-[640px]',
}

/** Título de las pantallas del panel en compu: 32px. */
export const TITULO_PANEL_COMPU = 'lg:text-[32px]'

/**
 * Resúmenes del panel (Inicio y Estadísticas): en el celular, una tarjeta con minis adentro; en compu, una fila de
 * tarjetas iguales. La tarjeta grande se vuelve transparente y cada número toma el aspecto de tarjeta.
 */
export const RESUMEN_COMPU = 'lg:grid lg:gap-4 lg:border-0 lg:bg-transparent lg:p-0'
export const DATO_COMPU = 'lg:rounded-tarjeta lg:border lg:border-borde lg:bg-superficie lg:p-4 xl:p-5'
