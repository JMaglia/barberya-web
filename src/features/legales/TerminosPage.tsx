import { linkTexto } from '../../lib/estilos'
import { PaginaLegal } from './PaginaLegal'
import { TextoLegal } from './TextoLegal'
import { seccionLegal } from './textosLegales'

const PARTES = [
  { id: 'barberos', titulo: 'Términos y condiciones para barberos' },
  { id: 'clientes', titulo: 'Términos para clientes que reservan turnos' },
].map((parte) => ({ ...parte, bloques: seccionLegal(parte.titulo) }))

/** /terminos: los de barberos y los de clientes, con un índice para saltar a cada parte. */
export function TerminosPage() {
  return (
    <PaginaLegal titulo="Términos y condiciones">
      <nav aria-label="Índice" className="rounded-tarjeta border border-borde bg-superficie px-4 py-2">
        <ul>
          {PARTES.map(({ id, titulo }) => (
            <li key={id}>
              <a href={`#${id}`} className={`${linkTexto} block py-2.5`}>
                {titulo}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {PARTES.map(({ id, titulo, bloques }) => (
        <section
          key={id}
          id={id}
          aria-labelledby={`${id}-titulo`}
          className="flex scroll-mt-6 flex-col gap-4"
        >
          <h2 id={`${id}-titulo`} className="text-2xl leading-tight font-bold">
            {titulo}
          </h2>
          <TextoLegal bloques={bloques} subtitulo="h3" />
        </section>
      ))}
    </PaginaLegal>
  )
}
