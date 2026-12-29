import { createMemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { esErrorDeVersion, recargarAlNavegar, recargarUnaVez, vigilarActualizaciones } from './actualizacion'
import { recargarPagina } from './recargarPagina'

vi.mock('./recargarPagina', () => ({ recargarPagina: vi.fn() }))

const recargar = vi.mocked(recargarPagina)
let dejarDeVigilar = () => {}

/** Simula el service worker del navegador. `controlada`: la página ya tenía uno al abrir. */
function simularServiceWorker(controlada: boolean) {
  const update = vi.fn().mockResolvedValue(undefined)
  const serviceWorker = Object.assign(new EventTarget(), {
    controller: controlada ? {} : null,
    getRegistration: vi.fn().mockResolvedValue({ update }),
  })
  vi.stubGlobal('navigator', { onLine: true, serviceWorker })
  return { update, activarVersion: () => serviceWorker.dispatchEvent(new Event('controllerchange')) }
}

/** Simula el lock del refresh de la sesión. `soltar` termina el refresh en curso. */
function simularLocks(ocupado: boolean) {
  let soltar = () => {}
  const libre = ocupado ? new Promise<void>((resolve) => (soltar = resolve)) : Promise.resolve()
  const request = vi.fn(
    async (_nombre: string, opciones: LockOptions, fn: (lock: object | null) => unknown) => {
      if (ocupado && opciones.ifAvailable) return void fn(null)
      await libre
      void fn({})
    },
  )
  vi.stubGlobal('navigator', { onLine: true, serviceWorker: navigator.serviceWorker, locks: { request } })
  return { request, soltar: () => soltar() }
}

function crearRouter(puedeRecargar = () => true) {
  const router = createMemoryRouter([{ path: '*', element: null }], {
    initialEntries: ['/panel/gastos/nuevo'],
  })
  recargarAlNavegar(router, puedeRecargar)
  return router
}

beforeEach(() => {
  recargar.mockClear()
  sessionStorage.clear()
})

afterEach(() => {
  dejarDeVigilar()
  dejarDeVigilar = () => {}
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('esErrorDeVersion', () => {
  it('reconoce solo el error que avisó vite:preloadError', () => {
    dejarDeVigilar = vigilarActualizaciones()
    const error = new TypeError('Failed to fetch dynamically imported module')
    window.dispatchEvent(Object.assign(new Event('vite:preloadError'), { payload: error }))
    expect(esErrorDeVersion(error)).toBe(true)
    expect(esErrorDeVersion(new Error('otro'))).toBe(false)
    expect(esErrorDeVersion(null)).toBe(false)
  })
})

describe('recargarUnaVez', () => {
  it('recarga una sola vez, no en bucle', async () => {
    expect(await recargarUnaVez()).toBe(true)
    expect(await recargarUnaVez()).toBe(false)
    expect(recargar).toHaveBeenCalledTimes(1)
  })

  it('con otro deploy más tarde vuelve a recargar', async () => {
    vi.useFakeTimers()
    await recargarUnaVez()
    vi.advanceTimersByTime(6 * 60 * 1000)
    expect(await recargarUnaVez()).toBe(true)
    expect(recargar).toHaveBeenCalledTimes(2)
  })

  it('si no se puede anotar la recarga, no recarga', async () => {
    vi.stubGlobal('sessionStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('bloqueado')
      },
    })
    expect(await recargarUnaVez()).toBe(false)
    expect(recargar).not.toHaveBeenCalled()
  })

  it('sin conexión no recarga', async () => {
    vi.stubGlobal('navigator', { onLine: false })
    expect(await recargarUnaVez()).toBe(false)
    expect(recargar).not.toHaveBeenCalled()
  })

  it('espera a que termine el refresh de la sesión', async () => {
    const { request, soltar } = simularLocks(true)
    expect(await recargarUnaVez()).toBe(true)
    await Promise.resolve()
    expect(recargar).not.toHaveBeenCalled()
    expect(request.mock.calls[0][0]).toBe('barberya-refresh')
    soltar()
    await vi.waitFor(() => expect(recargar).toHaveBeenCalledTimes(1))
  })
})

describe('recargarAlNavegar', () => {
  it('con una versión nueva recarga recién al pasar a otra pantalla', async () => {
    const { activarVersion } = simularServiceWorker(true)
    dejarDeVigilar = vigilarActualizaciones()
    const router = crearRouter()
    await router.navigate('/panel/gastos')
    activarVersion()
    expect(recargar).not.toHaveBeenCalled()

    await router.navigate('/panel/gastos?mes=2026-12')
    expect(recargar).not.toHaveBeenCalled()

    await router.navigate('/panel/agenda')
    expect(recargar).toHaveBeenCalledTimes(1)
  })

  it('la primera instalación del service worker no es una versión nueva; la siguiente, sí', async () => {
    const { activarVersion } = simularServiceWorker(false)
    dejarDeVigilar = vigilarActualizaciones()
    const router = crearRouter()
    activarVersion()
    await router.navigate('/panel/agenda')
    expect(recargar).not.toHaveBeenCalled()

    activarVersion()
    await router.navigate('/panel/clientes')
    expect(recargar).toHaveBeenCalledTimes(1)
  })

  it('con un guardado en curso lo deja para la próxima navegación', async () => {
    const { activarVersion } = simularServiceWorker(true)
    dejarDeVigilar = vigilarActualizaciones()
    let guardando = true
    const router = crearRouter(() => !guardando)
    activarVersion()
    await router.navigate('/panel/gastos')
    expect(recargar).not.toHaveBeenCalled()

    guardando = false
    await router.navigate('/panel/agenda')
    expect(recargar).toHaveBeenCalledTimes(1)
  })

  it('con un refresh de la sesión en curso no recarga', async () => {
    const { activarVersion } = simularServiceWorker(true)
    dejarDeVigilar = vigilarActualizaciones()
    const { request } = simularLocks(true)
    const router = crearRouter()
    activarVersion()
    await router.navigate('/panel/agenda')
    expect(request).toHaveBeenCalledTimes(1)
    expect(recargar).not.toHaveBeenCalled()
  })
})

it('al volver a la pestaña busca una versión nueva', async () => {
  const { update } = simularServiceWorker(true)
  dejarDeVigilar = vigilarActualizaciones()
  const visibilidad = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
  document.dispatchEvent(new Event('visibilitychange'))
  expect(navigator.serviceWorker.getRegistration).not.toHaveBeenCalled()

  visibilidad.mockReturnValue('visible')
  document.dispatchEvent(new Event('visibilitychange'))
  await vi.waitFor(() => expect(update).toHaveBeenCalledTimes(1))
})
