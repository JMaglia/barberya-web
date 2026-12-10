/** Clases compartidas por los campos de formulario (TextField, SelectField). */

export const etiquetaCampo = 'text-sm font-semibold text-texto-suave'

export const errorCampo = 'text-[13px] font-medium text-aviso'

/** Caja del campo: superficie, borde finito y radio de swatch. El foco se marca con el color del texto. */
export const campo =
  'w-full rounded-swatch border border-borde bg-superficie px-4 text-texto placeholder:text-apagado ' +
  'outline-none transition focus:border-texto disabled:opacity-60 ' +
  'aria-invalid:border-aviso'

/** Caja del campo cuando lleva un prefijo adentro: el borde va en el contenedor y el input queda sin borde. */
export const campoConPrefijo =
  'flex min-h-[50px] w-full items-center rounded-swatch border bg-superficie px-4 transition ' +
  'focus-within:border-texto has-disabled:opacity-60'

export const inputSinCaja =
  'min-w-0 flex-1 self-stretch bg-transparent text-texto placeholder:text-apagado outline-none'
