// Fechas en la zona horaria de la barbería, sin librerías: Intl.DateTimeFormat hace la conversión.

export type PartesFecha = {
  /** "YYYY-MM-DD". */
  fecha: string
  /** "HH:mm". */
  hora: string
  /** 0 (domingo) a 6 (sábado). */
  diaSemana: number
  anio: number
  /** 1 a 12. */
  mes: number
  dia: number
}

const formateadores = new Map<string, Intl.DateTimeFormat>()

function formateador(zona: string) {
  let f = formateadores.get(zona)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: zona,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    formateadores.set(zona, f)
  }
  return f
}

const dos = (n: number) => String(n).padStart(2, '0')

/** Fecha y hora de pared de un instante en la zona. */
function pared(ms: number, zona: string) {
  const valores: Record<string, number> = {}
  for (const parte of formateador(zona).formatToParts(new Date(ms))) {
    if (parte.type !== 'literal') valores[parte.type] = Number(parte.value)
  }
  return {
    anio: valores.year,
    mes: valores.month,
    dia: valores.day,
    hora: valores.hour % 24,
    minuto: valores.minute,
    segundo: valores.second,
  }
}

/** Minutos que la zona le suma a UTC en ese instante (Argentina: -180). */
function offsetMinutos(ms: number, zona: string) {
  const p = pared(ms, zona)
  const comoUtc = Date.UTC(p.anio, p.mes - 1, p.dia, p.hora, p.minuto, p.segundo)
  return Math.round((comoUtc - Math.floor(ms / 1000) * 1000) / 60000)
}

/** "-03:00". */
function textoOffset(minutos: number) {
  const signo = minutos < 0 ? '-' : '+'
  const abs = Math.abs(minutos)
  return `${signo}${dos(Math.floor(abs / 60))}:${dos(abs % 60)}`
}

/** Lo que muestra un reloj de la zona en ese instante. */
export function partesEnZona(instante: string | Date, zona: string): PartesFecha {
  const p = pared(new Date(instante).getTime(), zona)
  return {
    fecha: `${p.anio}-${dos(p.mes)}-${dos(p.dia)}`,
    hora: `${dos(p.hora)}:${dos(p.minuto)}`,
    diaSemana: new Date(Date.UTC(p.anio, p.mes - 1, p.dia)).getUTCDay(),
    anio: p.anio,
    mes: p.mes,
    dia: p.dia,
  }
}

/**
 * Instante ISO-8601 con offset ("2026-12-15T00:00:00-03:00") de una fecha y hora de pared en la zona.
 * Dos pasadas para acertar el offset también cerca de un cambio de horario de verano.
 */
export function instanteEnZona(fecha: string, hora: string, zona: string): string {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  const [h, m] = hora.split(':').map(Number)
  const comoUtc = Date.UTC(anio, mes - 1, dia, h, m)
  let offset = offsetMinutos(comoUtc, zona)
  const segundo = offsetMinutos(comoUtc - offset * 60000, zona)
  if (segundo !== offset) offset = segundo
  return `${fecha}T${hora}:00${textoOffset(offset)}`
}

/** Suma (o resta) días a una fecha "YYYY-MM-DD". */
export function sumarDias(fecha: string, dias: number): string {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  const d = new Date(Date.UTC(anio, mes - 1, dia + dias))
  return `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`
}
