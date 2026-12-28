import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { TextField } from './TextField'

describe('TextField', () => {
  it('asocia el label y marca el error', () => {
    render(<TextField label="Mail" error="Ingresá un mail válido" />)
    const campo = screen.getByLabelText('Mail')
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(campo).toHaveAccessibleDescription('Ingresá un mail válido')
  })

  it('con prefix muestra el texto fijo y se escribe solo lo variable', async () => {
    render(<TextField label="Tu link" prefix="barberya.app/" />)
    expect(screen.getByText('barberya.app/')).toBeInTheDocument()
    const campo = screen.getByLabelText('Tu link')
    await userEvent.type(campo, 'barberia-lucas')
    expect(campo).toHaveValue('barberia-lucas')
  })

  it('con prefix y error marca el campo como inválido', () => {
    render(<TextField label="Tu link" prefix="barberya.app/" error="Ese link ya está en uso" />)
    const campo = screen.getByLabelText('Tu link')
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(campo).toHaveAccessibleDescription('Ese link ya está en uso')
  })

  it('con type password, el ojito muestra y oculta lo escrito sin enviar el formulario', async () => {
    render(<TextField label="Contraseña" type="password" />)
    const campo = screen.getByLabelText('Contraseña')
    await userEvent.type(campo, 'secreta1')
    expect(campo).toHaveAttribute('type', 'password')

    const mostrar = screen.getByRole('button', { name: 'Mostrar contraseña' })
    expect(mostrar).toHaveAttribute('type', 'button')
    await userEvent.click(mostrar)
    expect(campo).toHaveAttribute('type', 'text')
    expect(campo).toHaveValue('secreta1')
    expect(campo).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }))
    expect(campo).toHaveAttribute('type', 'password')
  })
})
