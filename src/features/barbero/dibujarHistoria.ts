import '@fontsource/anton/latin-400.css'
import { repartirTurnos } from './historia'

/*
 * La historia de Instagram con los turnos libres de hoy, estilo "Noche" (docs/diseno/historia/referencia-historia.png).
 * Los colores son fijos: la imagen es la misma con la app en tema claro u oscuro.
 */

export const ANCHO = 1080
export const ALTO = 1920
const MARGEN = 90
const UTIL = ANCHO - MARGEN * 2

const COLOR = {
  fondo: '#181716',
  texto: '#f5eee4',
  suave: '#cfc3ae',
  apagado: '#a39a8f',
  tenue: '#85807a',
  borde: '#6d6965',
  oro: '#edb54d',
  sobreOro: '#1c1916',
  tijera: 'rgba(237, 181, 72, 0.11)',
}

const INTER = 'Inter, system-ui, sans-serif'
const ANTON = 'Anton, Impact, sans-serif'

export type DatosHistoria = {
  /** "sáb 3 ene". */
  fecha: string
  barberia: string
  /** Todas las horas libres ("HH:mm"): la imagen muestra las primeras. */
  horas: string[]
  /** Link corto, sin protocolo. */
  link: string
  /** Usuario de Instagram sin "@". La API todavía no lo da: sin él va el link. */
  instagram?: string
}

/** Genera el PNG. Falla si no se pueden cargar las fuentes o el navegador no puede dibujarlo. */
export async function generarHistoria(datos: DatosHistoria): Promise<Blob> {
  // El canvas no espera a las fuentes: sin esto dibujaría con una cualquiera.
  await Promise.all([
    document.fonts.load(`400 100px Anton`, '¿CORTÁS?0123456789:'),
    ...[400, 500, 600, 700].map((peso) => document.fonts.load(`${peso} 40px Inter`, 'Áa')),
  ])

  const canvas = document.createElement('canvas')
  canvas.width = ANCHO
  canvas.height = ALTO
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('El navegador no puede dibujar la historia')
  dibujarHistoria(ctx, datos)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('No se pudo crear el PNG de la historia'))
    }, 'image/png')
  })
}

function dibujarHistoria(ctx: CanvasRenderingContext2D, datos: DatosHistoria) {
  dibujarFondo(ctx)
  dibujarTijera(ctx)
  dibujarEncabezado(ctx, datos)
  dibujarTitulo(ctx)
  dibujarTurnos(ctx, datos.horas)
  dibujarPie(ctx, datos)
}

function dibujarFondo(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = COLOR.fondo
  ctx.fillRect(0, 0, ANCHO, ALTO)
  brillo(ctx, 880, 180, 620, 1000, '237, 170, 60', 0.21)
  brillo(ctx, 640, 420, 560, 900, '226, 96, 59', 0.05)
  dibujarGrano(ctx)
}

/** Luz ovalada que se apaga hacia los bordes. */
function brillo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radioX: number,
  radioY: number,
  rgb: string,
  opacidad: number,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(radioX / radioY, 1)
  const luz = ctx.createRadialGradient(0, 0, 0, 0, 0, radioY)
  luz.addColorStop(0, `rgba(${rgb}, ${opacidad})`)
  luz.addColorStop(0.5, `rgba(${rgb}, ${opacidad * 0.42})`)
  luz.addColorStop(1, `rgba(${rgb}, 0)`)
  ctx.fillStyle = luz
  ctx.fillRect(-radioY, -radioY, radioY * 2, radioY * 2)
  ctx.restore()
}

/** Grano suave: un cuadrado de ruido que se repite. */
function dibujarGrano(ctx: CanvasRenderingContext2D) {
  const lado = 256
  const mosaico = document.createElement('canvas')
  mosaico.width = lado
  mosaico.height = lado
  const ruido = mosaico.getContext('2d')
  if (!ruido) return
  const puntos = ruido.createImageData(lado, lado)
  for (let i = 0; i < puntos.data.length; i += 4) {
    puntos.data.fill(Math.random() < 0.5 ? 0 : 255, i, i + 3)
    puntos.data[i + 3] = Math.random() * 9
  }
  ruido.putImageData(puntos, 0, 0)
  const patron = ctx.createPattern(mosaico, 'repeat')
  if (!patron) return
  ctx.fillStyle = patron
  ctx.fillRect(0, 0, ANCHO, ALTO)
}

function dibujarTijera(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = COLOR.tijera
  ctx.lineWidth = 33
  ctx.lineCap = 'round'
  // Un solo trazo: donde se cruzan las hojas no se oscurece.
  ctx.beginPath()
  for (const [x, y] of [
    [740, 769],
    [829, 960],
  ]) {
    ctx.moveTo(x + 65, y)
    ctx.arc(x, y, 65, 0, Math.PI * 2)
  }
  ctx.moveTo(804, 792)
  ctx.lineTo(1086, 892)
  ctx.moveTo(856, 896)
  ctx.lineTo(951, 625)
  ctx.stroke()
}

function dibujarEncabezado(ctx: CanvasRenderingContext2D, { fecha, barberia }: DatosHistoria) {
  const estilo = { y: 153, peso: 600, color: COLOR.suave, espaciado: 0.16 }
  const anchoFecha = escribir(ctx, fecha.toUpperCase(), { ...estilo, x: MARGEN, tamanio: 35 })
  escribir(ctx, barberia.toUpperCase(), {
    ...estilo,
    x: ANCHO - MARGEN,
    alinear: 'derecha',
    tamanio: 35,
    tamanioMin: 24,
    anchoMax: UTIL - anchoFecha - 50,
  })
}

function dibujarTitulo(ctx: CanvasRenderingContext2D) {
  const estilo = { x: MARGEN, fuente: ANTON, peso: 700, tamanio: 187, espaciado: 0 }
  escribir(ctx, '¿TE', { ...estilo, y: 405, color: COLOR.texto })
  escribir(ctx, 'CORTÁS', { ...estilo, y: 572, color: COLOR.texto })
  escribir(ctx, 'HOY?', { ...estilo, y: 738, color: COLOR.oro })
  escribir(ctx, 'Me quedan estos lugares 👇', { x: MARGEN, y: 824, tamanio: 44, color: COLOR.suave })
}

const TURNOS_Y = 891
const SEPARACION = 22

function dibujarTurnos(ctx: CanvasRenderingContext2D, horas: string[]) {
  const { visibles, resto, columnas } = repartirTurnos(horas)
  const ancho = (UTIL - SEPARACION * (columnas - 1)) / columnas
  const grande = columnas === 2
  const alto = grande ? 210 : 147
  const tamanio = grande ? 110 : 75

  visibles.forEach((hora, i) => {
    const x = MARGEN + (i % columnas) * (ancho + SEPARACION)
    const y = TURNOS_Y + Math.floor(i / columnas) * (alto + SEPARACION)
    const primera = i === 0
    rectangulo(ctx, x + 2, y + 2, ancho - 4, alto - 4, alto / 2 - 2)
    ctx.lineWidth = 4
    ctx.strokeStyle = COLOR.oro
    ctx.stroke()
    if (primera) {
      ctx.fillStyle = COLOR.oro
      ctx.fill()
    }
    escribir(ctx, hora, {
      x: x + ancho / 2,
      // Centrada en la pastilla: los números miden 0,86 del tamaño de la letra.
      y: y + alto / 2 + tamanio * 0.43,
      alinear: 'centro',
      fuente: ANTON,
      espaciado: 0.02,
      tamanio,
      color: primera ? COLOR.sobreOro : COLOR.oro,
    })
  })

  if (resto > 0) {
    escribir(ctx, `+${resto} más en el link`, {
      x: MARGEN,
      y: 1458,
      peso: 600,
      tamanio: 40,
      color: COLOR.suave,
    })
  }
}

function dibujarPie(ctx: CanvasRenderingContext2D, { link, instagram }: DatosHistoria) {
  rectangulo(ctx, MARGEN + 2, 1532, UTIL - 4, 165, 42)
  ctx.lineWidth = 4
  ctx.lineCap = 'butt'
  ctx.strokeStyle = COLOR.borde
  ctx.setLineDash([12, 6])
  ctx.stroke()
  ctx.setLineDash([])
  escribir(ctx, 'acá va el sticker del link', {
    x: ANCHO / 2,
    y: 1628,
    alinear: 'centro',
    tamanio: 35,
    espaciado: 0.05,
    color: COLOR.tenue,
  })

  const anchoAyuda = escribir(ctx, 'reservá en el link', {
    x: ANCHO - MARGEN,
    y: 1798,
    alinear: 'derecha',
    peso: 500,
    tamanio: 30,
    color: COLOR.apagado,
  })
  escribir(ctx, instagram ? `@${instagram}` : link, {
    x: MARGEN,
    y: 1800,
    peso: 700,
    tamanio: 38,
    tamanioMin: 26,
    anchoMax: UTIL - anchoAyuda - 40,
    color: COLOR.texto,
  })
}

function rectangulo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ancho: number,
  alto: number,
  radio: number,
) {
  // Con arcTo y no roundRect, que falta en los Safari de antes de 2023.
  ctx.beginPath()
  ctx.moveTo(x + radio, y)
  ctx.arcTo(x + ancho, y, x + ancho, y + alto, radio)
  ctx.arcTo(x + ancho, y + alto, x, y + alto, radio)
  ctx.arcTo(x, y + alto, x, y, radio)
  ctx.arcTo(x, y, x + ancho, y, radio)
  ctx.closePath()
}

type Texto = {
  x: number
  /** Línea de base. */
  y: number
  color: string
  tamanio: number
  peso?: number
  fuente?: string
  alinear?: 'izquierda' | 'centro' | 'derecha'
  /** Entre letras, en proporción al tamaño. */
  espaciado?: number
  /** Si no entra, se achica hasta `tamanioMin` y después se corta con "…". */
  anchoMax?: number
  tamanioMin?: number
}

/** Escribe un renglón y devuelve lo que ocupó. */
function escribir(ctx: CanvasRenderingContext2D, texto: string, opciones: Texto): number {
  const { x, y, color, peso = 400, fuente = INTER, alinear = 'izquierda', espaciado = 0 } = opciones
  const { anchoMax = Infinity, tamanioMin = opciones.tamanio } = opciones
  let tamanio = opciones.tamanio
  let letras = Array.from(texto)

  // Letra por letra si hay espaciado: ctx.letterSpacing falta en los Safari viejos.
  const medir = () => {
    ctx.font = `${peso} ${tamanio}px ${fuente}`
    if (espaciado === 0) return ctx.measureText(letras.join('')).width
    const anchoLetras = letras.reduce((suma, letra) => suma + ctx.measureText(letra).width, 0)
    return anchoLetras + espaciado * tamanio * (letras.length - 1)
  }

  let ancho = medir()
  while (ancho > anchoMax && tamanio > tamanioMin) {
    tamanio--
    ancho = medir()
  }
  while (ancho > anchoMax && letras.length > 2) {
    letras = [...letras.slice(0, -2), '…']
    ancho = medir()
  }

  ctx.fillStyle = color
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  let cursor = x - (alinear === 'centro' ? ancho / 2 : alinear === 'derecha' ? ancho : 0)
  if (espaciado === 0) ctx.fillText(letras.join(''), cursor, y)
  else {
    for (const letra of letras) {
      ctx.fillText(letra, cursor, y)
      cursor += ctx.measureText(letra).width + espaciado * tamanio
    }
  }
  return ancho
}
