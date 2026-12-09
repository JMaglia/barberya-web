import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button } from './Button'
import { describe, expect, it, vi } from 'vitest'

describe('Button', () => {
  it('llama a onClick y por defecto es type="button"', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Reservar</Button>)
    const boton = screen.getByRole('button', { name: 'Reservar' })
    expect(boton).toHaveAttribute('type', 'button')
    await userEvent.click(boton)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('con loading queda deshabilitado, muestra el spinner y no dispara onClick', async () => {
    const onClick = vi.fn()
    render(
      <Button loading onClick={onClick}>
        Reservar
      </Button>,
    )
    const boton = screen.getByRole('button', { name: /Reservar/ })
    expect(boton).toBeDisabled()
    expect(boton).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
    await userEvent.click(boton)
    expect(onClick).not.toHaveBeenCalled()
  })
})
