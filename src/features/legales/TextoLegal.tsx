import { Fragment } from 'react'
import type { Bloque } from './textosLegales'

type TextoLegalProps = {
  bloques: Bloque[]
  /** Etiqueta de los subtítulos, según de qué título cuelgan. */
  subtitulo: 'h2' | 'h3'
}

export function TextoLegal({ bloques, subtitulo }: TextoLegalProps) {
  return (
    <div className="flex flex-col gap-4 leading-relaxed wrap-break-word text-texto-suave">
      {bloques.map((bloque, i) => (
        <BloqueLegal key={i} bloque={bloque} subtitulo={subtitulo} />
      ))}
    </div>
  )
}

function BloqueLegal({ bloque, subtitulo: Subtitulo }: { bloque: Bloque; subtitulo: 'h2' | 'h3' }) {
  switch (bloque.tipo) {
    case 'titulo':
      return <Subtitulo className="mt-4 text-lg leading-snug font-bold text-texto">{bloque.texto}</Subtitulo>
    case 'parrafo':
      return (
        <p>
          <ConNegrita texto={bloque.texto} />
        </p>
      )
    case 'cita':
      return (
        <blockquote className="border-l-2 border-borde-fuerte pl-4 text-[15px]">
          <ConNegrita texto={bloque.texto} />
        </blockquote>
      )
    case 'lista':
      return (
        <ul className="flex list-disc flex-col gap-2 pl-6 marker:text-apagado">
          <Items items={bloque.items} />
        </ul>
      )
    case 'numerada':
      return (
        <ol start={bloque.desde} className="flex list-decimal flex-col gap-2 pl-6 marker:text-apagado">
          <Items items={bloque.items} />
        </ol>
      )
    case 'tabla':
      return <Tabla encabezado={bloque.encabezado} filas={bloque.filas} />
  }
}

function Items({ items }: { items: string[] }) {
  return items.map((item, i) => (
    <li key={i} className="pl-1">
      <ConNegrita texto={item} />
    </li>
  ))
}

/** En el celular se desliza de costado dentro de su recuadro (con foco, para moverla también con el teclado). */
function Tabla({ encabezado, filas }: { encabezado: string[]; filas: string[][] }) {
  return (
    <div
      role="region"
      aria-label={`Tabla: ${encabezado.join(', ')}`}
      tabIndex={0}
      className="overflow-x-auto rounded-tarjeta border border-borde bg-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
    >
      <table className="w-full min-w-[520px] text-left text-[15px] leading-normal">
        <thead>
          <tr>
            {encabezado.map((celda) => (
              <th key={celda} scope="col" className="px-4 py-3 text-detalle font-semibold">
                {celda}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila, i) => (
            <tr key={i} className="border-t border-borde align-top">
              {fila.map((celda, j) => (
                <td key={j} className={j === 0 ? 'px-4 py-3 font-semibold text-texto' : 'px-4 py-3'}>
                  <ConNegrita texto={celda} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** `**texto**` en negrita. Al partir por los asteriscos, las partes impares son las marcadas. */
function ConNegrita({ texto }: { texto: string }) {
  return texto.split('**').map((parte, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-texto">
        {parte}
      </strong>
    ) : (
      <Fragment key={i}>{parte}</Fragment>
    ),
  )
}
