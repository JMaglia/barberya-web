import { PaginaLegal } from './PaginaLegal'
import { TextoLegal } from './TextoLegal'
import { seccionLegal } from './textosLegales'

const TITULO = 'Política de privacidad'
const bloques = seccionLegal(TITULO)

/** /privacidad. */
export function PrivacidadPage() {
  return (
    <PaginaLegal titulo={TITULO}>
      <TextoLegal bloques={bloques} subtitulo="h2" />
    </PaginaLegal>
  )
}
