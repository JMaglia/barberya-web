/**
 * Texto en color aviso para un Button secondary/ghost (Cancelar, Cerrar sesión). Va con `!`: el botón ya trae
 * `text-texto`, que en el CSS generado queda después de `text-aviso` y le ganaría.
 */
export const CLASE_AVISO = 'text-aviso!'

/** Tarjeta principal de Mis turnos: borde y luz dorada suaves. Una sola por pantalla. */
export const CLASE_TARJETA_PRINCIPAL =
  'border-oro/35! bg-superficie-solida! bg-linear-160 from-oro/10 to-transparent to-60%'

/** Etiqueta (Label) en dorado, solo para la de la tarjeta principal. */
export const CLASE_ETIQUETA_PRINCIPAL = 'text-oro-texto!'

/** Botones chicos adentro de las tarjetas (44px, que es lo mínimo para tocar cómodo). */
export const CLASE_BOTON_CHICO = 'min-h-11! px-2.5! text-sm! whitespace-nowrap'
