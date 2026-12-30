import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { escucharAgregarAInicio } from '../../lib/agregarAInicio'
import { limpiarDispositivo, ofrecerPrompt, simularDispositivo, UA } from '../../test/dispositivo'
import { renderConRutas } from '../../test/renderConRutas'
import { GuiaInicioModal } from './GuiaInicioModal'

let dejarDeEscuchar = () => {}
beforeEach(() => {
  dejarDeEscuchar = escucharAgregarAInicio()
})
afterEach(() => {
  act(() => dejarDeEscuchar())
  limpiarDispositivo()
})

function renderizar() {
  const onClose = vi.fn()
  renderConRutas(<GuiaInicioModal open onClose={onClose} ruta="/panel" />, { ruta: '/panel' })
  return { onClose, guia: within(screen.getByRole('dialog', { name: 'Agregar a inicio' })) }
}

const pasos = (guia: ReturnType<typeof renderizar>['guia']) =>
  guia.getAllByRole('listitem').map((paso) => paso.textContent)

describe('GuiaInicioModal', () => {
  it('Android sin aviso: el menú del navegador', () => {
    simularDispositivo(UA.android)
    expect(pasos(renderizar().guia)).toEqual([
      '1Tocá el menú ⋮ del navegador.',
      '2Elegí “Agregar a pantalla principal” o “Instalar app”.',
    ])
  })

  it('iPhone: Compartir, Agregar a inicio, Agregar', () => {
    simularDispositivo(UA.iphone)
    expect(pasos(renderizar().guia)).toEqual([
      '1Tocá Compartir. Puede estar dentro de los tres puntitos.',
      '2Elegí “Agregar a inicio”.',
      '3Tocá “Agregar”.',
    ])
  })

  it('compu: sugiere abrirla desde el celular', () => {
    simularDispositivo(UA.windows)
    expect(renderizar().guia.getByText(/Abrí BarberYA desde el celular/)).toBeInTheDocument()
  })

  it('con aviso del navegador: lo muestra y se cierra cuando responde', async () => {
    simularDispositivo(UA.android)
    const { prompt } = ofrecerPrompt()
    const { guia, onClose } = renderizar()
    expect(
      guia.getByText('Si Chrome te pregunta si querés instalarla, aceptá: es solo el ícono en tu inicio.'),
    ).toBeInTheDocument()

    await userEvent.click(guia.getByRole('button', { name: 'Agregar' }))
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
    expect(prompt).toHaveBeenCalledTimes(1)
  })

  it('si el aviso falla, quedan los pasos a mano', async () => {
    simularDispositivo(UA.android)
    ofrecerPrompt(() => Promise.reject(new Error('no')))
    const { guia, onClose } = renderizar()
    await userEvent.click(guia.getByRole('button', { name: 'Agregar' }))
    expect(await guia.findByText(/Tocá el menú/)).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('navegador interno: copia el link para abrirlo en Chrome o Safari', async () => {
    const usuario = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    simularDispositivo(`${UA.iphone} Instagram`)
    const { guia } = renderizar()
    expect(pasos(guia)[1]).toBe('2Abrilo en Chrome o Safari y agregala desde ahí.')

    await usuario.click(guia.getByRole('button', { name: 'Copiar link' }))
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/panel`)
    expect(await guia.findByText('Link copiado')).toBeInTheDocument()
  })

  it('navegador interno: si no se puede copiar, avisa y el link queda a la vista', async () => {
    const usuario = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('no'))
    simularDispositivo(`${UA.android} musical_ly`)
    const { guia } = renderizar()
    await usuario.click(guia.getByRole('button', { name: 'Copiar link' }))
    expect(await guia.findByText(/No pudimos copiarlo/)).toBeInTheDocument()
    expect(guia.getByText(`${window.location.origin}/panel`)).toBeInTheDocument()
  })
})
