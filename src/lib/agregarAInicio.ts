import { useSyncExternalStore } from 'react'

/** Cómo se agrega BarberYA a la pantalla de inicio en este dispositivo. */
export type CasoInicio =
  | 'agregada' // Ya está abierta desde el ícono.
  | 'navegador-interno' // El de Instagram, Facebook o TikTok: no permite agregarla.
  | 'prompt' // El navegador tiene su propio aviso (Chrome y similares).
  | 'ios'
  | 'android'
  | 'compu'

/** Evento de Chromium: todavía no está en los tipos del DOM. */
interface EventoInstalacion extends Event {
  prompt(): Promise<unknown>
  readonly userChoice: Promise<unknown>
}

const CLAVE_POSPUESTO = 'barberya-inicio-pospuesto'
const DIAS_POSPUESTO_MS = 30 * 24 * 60 * 60 * 1000

const NAVEGADOR_INTERNO = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok/i

let evento: EventoInstalacion | null = null
const avisos = new Set<() => void>()

function guardarEvento(nuevo: EventoInstalacion | null) {
  evento = nuevo
  avisos.forEach((avisar) => avisar())
}

/**
 * Guarda el aviso del navegador para mostrarlo cuando la persona toque "Agregar". Se llama una vez, al arrancar: el
 * evento puede llegar antes de que cargue el panel (lazy). Devuelve cómo dejar de escuchar.
 */
export function escucharAgregarAInicio() {
  const escuchas = new AbortController()
  const { signal } = escuchas
  window.addEventListener(
    'beforeinstallprompt',
    (e) => {
      e.preventDefault()
      guardarEvento(e as EventoInstalacion)
    },
    { signal },
  )
  window.addEventListener('appinstalled', () => guardarEvento(null), { signal })
  return () => {
    escuchas.abort()
    guardarEvento(null)
  }
}

// jsdom no tiene matchMedia.
const consultaIcono = () => window.matchMedia?.('(display-mode: standalone)')

const abiertaDesdeElIcono = () =>
  (consultaIcono()?.matches ?? false) || (navigator as { standalone?: boolean }).standalone === true

// El iPad se presenta como una Mac, pero con pantalla táctil.
const esIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

const esAndroid = () => /Android/i.test(navigator.userAgent)

function detectarCaso(): CasoInicio {
  if (abiertaDesdeElIcono()) return 'agregada'
  if (NAVEGADOR_INTERNO.test(navigator.userAgent)) return 'navegador-interno'
  if (evento) return 'prompt'
  if (esIos()) return 'ios'
  return esAndroid() ? 'android' : 'compu'
}

function suscribir(avisar: () => void) {
  const consulta = consultaIcono()
  avisos.add(avisar)
  consulta?.addEventListener('change', avisar)
  return () => {
    avisos.delete(avisar)
    consulta?.removeEventListener('change', avisar)
  }
}

/**
 * Muestra el aviso del navegador (hay que llamarla directo desde el click). Devuelve `false` si no se pudo mostrar. El
 * evento sirve una sola vez: se descarta cuando la persona responde.
 */
async function agregar() {
  const actual = evento
  if (!actual) return false
  try {
    await actual.prompt()
    await actual.userChoice
    return true
  } catch {
    return false
  } finally {
    // Si mientras tanto llegó uno nuevo, ese sirve.
    if (evento === actual) guardarEvento(null)
  }
}

export function useAgregarAInicio() {
  const caso = useSyncExternalStore(suscribir, detectarCaso)
  // Aparte del caso: Chrome de compu también tiene aviso propio.
  return { caso, esCelular: esIos() || esAndroid(), agregar }
}

/** Por si no se puede guardar: vale hasta recargar. */
let pospuestoEnMemoria = 0

/** Si en los últimos 30 días se respondió el pop-up en este dispositivo. */
export function estaPospuesto() {
  let desde = pospuestoEnMemoria
  try {
    desde = Math.max(desde, Number(localStorage.getItem(CLAVE_POSPUESTO)) || 0)
  } catch {
    // Almacenamiento bloqueado: queda lo que haya en memoria.
  }
  return Date.now() - desde < DIAS_POSPUESTO_MS
}

/** Oculta el pop-up por 30 días. */
export function posponer() {
  try {
    localStorage.setItem(CLAVE_POSPUESTO, String(Date.now()))
  } catch {
    pospuestoEnMemoria = Date.now()
  }
}
