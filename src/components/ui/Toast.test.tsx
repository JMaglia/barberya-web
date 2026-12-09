import { act, render, screen } from '@testing-library/react'
import { TOAST_DURACION_MS, ToastProvider } from './ToastProvider'
import { useToast } from './useToast'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

function Disparador() {
  const { toast } = useToast()
  return (
    <>
      <button onClick={() => toast({ tipo: 'exito', mensaje: 'Turno reservado' })}>Reservar</button>
      <button onClick={() => toast({ tipo: 'error', mensaje: 'Algo falló' })}>Fallar</button>
    </>
  )
}

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('aparece en la región aria-live y se va solo a los 4 s', () => {
    render(
      <ToastProvider>
        <Disparador />
      </ToastProvider>,
    )
    act(() => screen.getByRole('button', { name: 'Reservar' }).click())

    const aviso = screen.getByRole('status')
    expect(aviso).toHaveTextContent('Turno reservado')
    expect(aviso.closest('[aria-live]')).toHaveAttribute('aria-live', 'polite')

    act(() => vi.advanceTimersByTime(TOAST_DURACION_MS - 1))
    expect(screen.getByText('Turno reservado')).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(1))
    expect(screen.queryByText('Turno reservado')).not.toBeInTheDocument()
  })

  it('los errores se anuncian como alert', () => {
    render(
      <ToastProvider>
        <Disparador />
      </ToastProvider>,
    )
    act(() => screen.getByRole('button', { name: 'Fallar' }).click())
    expect(screen.getByRole('alert')).toHaveTextContent('Algo falló')
  })
})
