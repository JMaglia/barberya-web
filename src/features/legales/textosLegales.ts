import markdown from '../../../docs/legales/textos-legales.md?raw'

/** Los textos salen solo de docs/legales/textos-legales.md: para cambiarlos se edita ese archivo. */

export type Bloque =
  | { tipo: 'titulo' | 'parrafo' | 'cita'; texto: string }
  | { tipo: 'lista'; items: string[] }
  /** `desde`: el número del primer ítem (una tabla puede cortar la lista). */
  | { tipo: 'numerada'; desde: number; items: string[] }
  | { tipo: 'tabla'; encabezado: string[]; filas: string[][] }

const lineas = markdown.split(/\r?\n/)

export const ACTUALIZACION = buscarActualizacion()

function buscarActualizacion(): string {
  const linea = lineas.find((l) => l.startsWith('Última actualización:'))
  if (!linea) throw new Error('Falta "Última actualización" en textos-legales.md')
  return linea.replace(/\.$/, '')
}

/** Los bloques de la parte que empieza con `## titulo`. */
export function seccionLegal(titulo: string): Bloque[] {
  const inicio = lineas.indexOf(`## ${titulo}`)
  if (inicio === -1) throw new Error(`Falta "## ${titulo}" en textos-legales.md`)
  const fin = lineas.findIndex((l, i) => i > inicio && l.startsWith('## '))
  return aBloques(lineas.slice(inicio + 1, fin === -1 ? undefined : fin))
}

/** Solo el markdown que usan los textos (ver docs/legales/README.md). Cada párrafo o ítem ocupa un renglón. */
export function aBloques(renglones: string[]): Bloque[] {
  const bloques: Bloque[] = []
  for (const renglon of renglones) {
    const linea = renglon.trim()
    if (linea === '') continue
    const ultimo = bloques.at(-1)
    const numero = /^(\d+)\. (.*)$/.exec(linea)

    if (linea.startsWith('### ')) {
      bloques.push({ tipo: 'titulo', texto: linea.slice(4) })
    } else if (linea.startsWith('> ')) {
      bloques.push({ tipo: 'cita', texto: linea.slice(2) })
    } else if (linea.startsWith('- ')) {
      if (ultimo?.tipo === 'lista') ultimo.items.push(linea.slice(2))
      else bloques.push({ tipo: 'lista', items: [linea.slice(2)] })
    } else if (numero) {
      if (ultimo?.tipo === 'numerada') ultimo.items.push(numero[2])
      else bloques.push({ tipo: 'numerada', desde: Number(numero[1]), items: [numero[2]] })
    } else if (linea.startsWith('|')) {
      const celdas = linea
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((celda) => celda.trim())
      if (ultimo?.tipo !== 'tabla') bloques.push({ tipo: 'tabla', encabezado: celdas, filas: [] })
      else if (!celdas.every((celda) => /^:?-+:?$/.test(celda))) ultimo.filas.push(celdas)
    } else {
      bloques.push({ tipo: 'parrafo', texto: linea })
    }
  }
  return bloques
}
