import { linkTexto } from '../../lib/estilos'

/** Debajo del alta y del ingreso. En otra pestaña, para no perder lo que ya se escribió en el formulario. */
export function AvisoLegal() {
  return (
    <p className="text-center text-detalle">
      Al continuar aceptás los{' '}
      <a href="/terminos" target="_blank" rel="noopener" className={linkTexto}>
        Términos
      </a>{' '}
      y la{' '}
      <a href="/privacidad" target="_blank" rel="noopener" className={linkTexto}>
        Política de privacidad
      </a>
    </p>
  )
}
