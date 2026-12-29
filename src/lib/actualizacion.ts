import type { createBrowserRouter } from 'react-router'
import { LOCK_REFRESH } from '../api/refresh'
import { recargarPagina } from './recargarPagina'

/**
 * Qué hace la app cuando hay un deploy con la página abierta. El service worker nuevo se activa solo (autoUpdate) y
 * borra los chunks de la versión anterior: la página abierta tiene que recargarse, sin interrumpir a nadie.
 */

const CLAVE_RECARGA = 'barberya-recarga'
/** Si el chunk vuelve a fallar dentro de este rato, no se recarga de nuevo: se muestra el aviso. */
const ESPERA_ENTRE_RECARGAS_MS = 5 * 60 * 1000
/** Lo que se retiene el lock del refresh mientras el navegador recarga. */
const ESPERA_RECARGA_MS = 10_000

const erroresDeVersion = new WeakSet<object>()
let hayVersionNueva = false

/** El error viene de un chunk que no se pudo cargar (lo avisa Vite con `vite:preloadError`). */
export function esErrorDeVersion(error: unknown) {
  return typeof error === 'object' && error !== null && erroresDeVersion.has(error)
}

/** Escucha los chunks que fallan y las versiones nuevas. Se llama una vez, al arrancar. Devuelve cómo dejar de hacerlo. */
export function vigilarActualizaciones() {
  const escuchas = new AbortController()
  const { signal } = escuchas

  // Sin preventDefault: el error sigue hasta el errorElement del router, que decide si recarga.
  window.addEventListener('vite:preloadError', ({ payload }) => erroresDeVersion.add(payload), { signal })

  if ('serviceWorker' in navigator) {
    const { serviceWorker } = navigator
    // En la primera visita el service worker también toma el control, pero no hay versión anterior.
    let controlada = serviceWorker.controller !== null
    serviceWorker.addEventListener(
      'controllerchange',
      () => {
        if (controlada) hayVersionNueva = true
        controlada = true
      },
      { signal },
    )
    // Al cargar ya la busca el registro del service worker. Esto cubre la pestaña o la app instalada que queda abierta.
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.visibilityState !== 'visible') return
        serviceWorker
          .getRegistration()
          .then((registro) => registro?.update())
          .catch(() => {}) // Sin conexión: se busca la próxima vez.
      },
      { signal },
    )
  }

  return () => {
    escuchas.abort()
    hayVersionNueva = false
  }
}

/**
 * Recarga sin cortar un refresh de la sesión: si se perdiera la cookie rotada, el próximo refresh mandaría la vieja y el
 * backend cerraría todas las sesiones. Con `siEstaLibre`, si hay un refresh en curso no recarga.
 */
function recargarSinCortarRefresh(siEstaLibre: boolean) {
  const locks = navigator.locks as LockManager | undefined
  if (!locks?.request) {
    recargarPagina()
    return
  }
  void locks.request(LOCK_REFRESH, { ifAvailable: siEstaLibre }, (lock) => {
    if (!lock) return
    recargarPagina()
    // Hasta que la página se vaya, que no empiece otro refresh.
    return new Promise((resolve) => setTimeout(resolve, ESPERA_RECARGA_MS))
  })
}

/**
 * Recarga porque falló un chunk. Devuelve `false`, sin recargar, si ya se recargó hace poco, si no se puede anotar
 * (quedaría en bucle) o si no hay conexión.
 */
export async function recargarUnaVez() {
  if (!navigator.onLine) return false
  try {
    const ultima = Number(sessionStorage.getItem(CLAVE_RECARGA))
    if (Date.now() - ultima < ESPERA_ENTRE_RECARGAS_MS) return false
    sessionStorage.setItem(CLAVE_RECARGA, String(Date.now()))
  } catch {
    return false
  }
  recargarSinCortarRefresh(false)
  return true
}

type Router = Pick<ReturnType<typeof createBrowserRouter>, 'state' | 'subscribe'>

/**
 * Con una versión nueva activa, recarga al pasar a otra pantalla: nunca con un formulario a medio completar. La URL y el
 * state de la navegación se conservan. `puedeRecargar` permite postergarlo hasta la próxima navegación.
 */
export function recargarAlNavegar(router: Router, puedeRecargar: () => boolean) {
  let anterior = router.state.location.pathname
  return router.subscribe(({ location, navigation, errors }) => {
    if (navigation.state !== 'idle' || location.pathname === anterior) return
    anterior = location.pathname
    // La raíz ya sale sola a la landing (InicioPage), y si la ruta falló decide ErrorDeRuta.
    if (!hayVersionNueva || errors || anterior === '/' || !puedeRecargar()) return
    recargarSinCortarRefresh(true)
  })
}
