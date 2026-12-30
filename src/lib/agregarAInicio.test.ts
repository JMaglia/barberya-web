import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { limpiarDispositivo, ofrecerPrompt, simularDispositivo, UA } from '../test/dispositivo'
import { escucharAgregarAInicio, estaPospuesto, posponer, useAgregarAInicio } from './agregarAInicio'

let dejarDeEscuchar = () => {}
beforeEach(() => {
  dejarDeEscuchar = escucharAgregarAInicio()
})
afterEach(() => {
  act(() => dejarDeEscuchar())
  limpiarDispositivo()
  vi.useRealTimers()
})

const usar = () => renderHook(() => useAgregarAInicio()).result

describe('useAgregarAInicio: casos', () => {
  it.each([
    ['Android sin aviso', UA.android, {}, 'android', true],
    ['iPhone', UA.iphone, {}, 'ios', true],
    ['iPad, que se presenta como Mac', UA.mac, { tactil: true }, 'ios', true],
    ['Mac', UA.mac, {}, 'compu', false],
    ['Windows', UA.windows, {}, 'compu', false],
    ['abierta desde el ícono', UA.android, { desdeIcono: true }, 'agregada', true],
    ['abierta desde el ícono en iPhone', UA.iphone, { standalone: true }, 'agregada', true],
    ['iPhone en Safari', UA.iphone, { standalone: false }, 'ios', true],
  ] as const)('%s', (_nombre, ua, opciones, caso, esCelular) => {
    simularDispositivo(ua, opciones)
    expect(usar().current).toMatchObject({ caso, esCelular })
  })

  const marcas = [
    'Instagram 390.0.0.0',
    'FBAN/FBIOS',
    'FBAV/500.0',
    'FB_IAB/FB4A',
    'musical_ly_39.1.0',
    'BytedanceWebview/d8a21c6',
    'TikTok 39.1.0',
    'tiktok',
  ]
  it.each(marcas.flatMap((marca) => [[marca, UA.android] as const, [marca, UA.iphone] as const]))(
    'navegador interno: %s en %s',
    (marca, ua) => {
      simularDispositivo(`${ua} ${marca}`)
      expect(usar().current).toMatchObject({ caso: 'navegador-interno', esCelular: true })
    },
  )

  it('prioridad: agregada, navegador interno, aviso del navegador, sistema', () => {
    ofrecerPrompt()
    simularDispositivo(UA.android)
    expect(usar().current.caso).toBe('prompt')
    simularDispositivo(`${UA.android} Instagram`)
    expect(usar().current.caso).toBe('navegador-interno')
    simularDispositivo(`${UA.android} Instagram`, { desdeIcono: true })
    expect(usar().current.caso).toBe('agregada')
  })

  it('en compu con aviso del navegador no es celular', () => {
    simularDispositivo(UA.windows)
    ofrecerPrompt()
    expect(usar().current).toMatchObject({ caso: 'prompt', esCelular: false })
  })
})

describe('useAgregarAInicio: aviso del navegador', () => {
  beforeEach(() => simularDispositivo(UA.android))

  it('si llega antes de montar no se pierde, y frena el aviso automático', () => {
    const { evento } = ofrecerPrompt()
    expect(evento.defaultPrevented).toBe(true)
    expect(usar().current.caso).toBe('prompt')
  })

  it('si llega después de montar, se actualiza', () => {
    const hook = usar()
    expect(hook.current.caso).toBe('android')
    ofrecerPrompt()
    expect(hook.current.caso).toBe('prompt')
  })

  it('agregar() lo muestra una sola vez y lo descarta', async () => {
    const { prompt } = ofrecerPrompt()
    const hook = usar()
    await act(async () => expect(await hook.current.agregar()).toBe(true))
    expect(prompt).toHaveBeenCalledTimes(1)
    expect(hook.current.caso).toBe('android')
    await act(async () => expect(await hook.current.agregar()).toBe(false))
    expect(prompt).toHaveBeenCalledTimes(1)
  })

  it('agregar() devuelve false si el navegador no lo muestra', async () => {
    ofrecerPrompt(() => Promise.reject(new Error('no')))
    const hook = usar()
    await act(async () => expect(await hook.current.agregar()).toBe(false))
    expect(hook.current.caso).toBe('android')
  })

  it('appinstalled lo descarta', () => {
    ofrecerPrompt()
    const hook = usar()
    act(() => void window.dispatchEvent(new Event('appinstalled')))
    expect(hook.current.caso).toBe('android')
  })
})

describe('posponer', () => {
  it('dura 30 días', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'))
    expect(estaPospuesto()).toBe(false)
    posponer()
    vi.setSystemTime(new Date('2026-12-30T12:00:00Z'))
    expect(estaPospuesto()).toBe(true)
    vi.setSystemTime(new Date('2026-12-31T12:00:00Z'))
    expect(estaPospuesto()).toBe(false)
  })

  it('un valor guardado que no se entiende no lo oculta', () => {
    localStorage.setItem('barberya-inicio-pospuesto', 'ayer')
    expect(estaPospuesto()).toBe(false)
  })

  it('sin almacenamiento no falla y sigue oculto hasta recargar', async () => {
    // Módulo aparte: lo que queda en memoria no pasa a otros tests.
    vi.resetModules()
    const aparte = await import('./agregarAInicio')
    const bloqueado = () => {
      throw new Error('bloqueado')
    }
    vi.stubGlobal('localStorage', { getItem: bloqueado, setItem: bloqueado })
    expect(aparte.estaPospuesto()).toBe(false)
    aparte.posponer()
    expect(aparte.estaPospuesto()).toBe(true)
  })
})
