import { act, cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { escucharAgregarAInicio } from '../../lib/agregarAInicio'
import { limpiarDispositivo, ofrecerPrompt, simularDispositivo, UA } from '../../test/dispositivo'
import { renderConRutas } from '../../test/renderConRutas'
import { PopupAgregarAInicio } from './PopupAgregarAInicio'

let dejarDeEscuchar = () => {}
beforeEach(() => {
  dejarDeEscuchar = escucharAgregarAInicio()
})
afterEach(() => {
  act(() => dejarDeEscuchar())
  limpiarDispositivo()
  vi.useRealTimers()
})

function renderizar() {
  cleanup()
  renderConRutas(<PopupAgregarAInicio titulo="Tené tu agenda a mano" ruta="/panel" />, { ruta: '/panel' })
}

const popup = () => screen.queryByRole('dialog', { name: 'Tené tu agenda a mano' })
const guia = () => screen.queryByRole('dialog', { name: 'Agregar a inicio' })
const tocar = (name: string) => userEvent.click(screen.getByRole('button', { name }))

describe('PopupAgregarAInicio', () => {
  it.each([
    ['Android', UA.android],
    ['iPhone', UA.iphone],
    ['TikTok', `${UA.iphone} BytedanceWebview`],
  ])('en %s aparece, y "Agregar" abre la guía', async (_nombre, ua) => {
    simularDispositivo(ua)
    renderizar()
    expect(popup()).toHaveTextContent(
      'Agregá BarberYA a tu pantalla de inicio y entrá con un toque. No tenés que descargar nada de una tienda.',
    )
    await tocar('Agregar')
    expect(popup()).not.toBeInTheDocument()
    expect(guia()).toBeInTheDocument()

    renderizar()
    expect(popup()).not.toBeInTheDocument()
  })

  it('con aviso del navegador, "Agregar" lo muestra sin abrir la guía', async () => {
    simularDispositivo(UA.android)
    const { prompt } = ofrecerPrompt()
    renderizar()
    await tocar('Agregar')
    await waitFor(() => expect(prompt).toHaveBeenCalledTimes(1))
    expect(popup()).not.toBeInTheDocument()
    expect(guia()).not.toBeInTheDocument()
  })

  it('si el aviso del navegador falla, abre la guía', async () => {
    simularDispositivo(UA.android)
    ofrecerPrompt(() => Promise.reject(new Error('no')))
    renderizar()
    await tocar('Agregar')
    await waitFor(() => expect(guia()).toBeInTheDocument())
  })

  it.each(['Ahora no', 'Cerrar'])('"%s" lo oculta 30 días', async (boton) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'))
    simularDispositivo(UA.iphone)
    renderizar()
    await tocar(boton)
    expect(popup()).not.toBeInTheDocument()
    expect(guia()).not.toBeInTheDocument()

    vi.setSystemTime(new Date('2026-12-30T12:00:00Z'))
    renderizar()
    expect(popup()).not.toBeInTheDocument()

    vi.setSystemTime(new Date('2026-12-31T12:00:00Z'))
    renderizar()
    expect(popup()).toBeInTheDocument()
  })

  it('en compu no aparece, aunque el navegador ofrezca su aviso', () => {
    simularDispositivo(UA.windows)
    ofrecerPrompt()
    renderizar()
    expect(popup()).not.toBeInTheDocument()
  })

  it.each([
    ['Android', UA.android, { desdeIcono: true }],
    ['iPhone', UA.iphone, { standalone: true }],
  ])('abierta desde el ícono en %s no aparece nada', (_nombre, ua, opciones) => {
    simularDispositivo(ua, opciones)
    renderizar()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
