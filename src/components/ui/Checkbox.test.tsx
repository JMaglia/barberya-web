import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Checkbox } from './Checkbox'

describe('Checkbox', () => {
  it('se marca y desmarca tocando el texto', async () => {
    render(<Checkbox label="Mantener sesión iniciada" defaultChecked />)
    const casilla = screen.getByRole('checkbox', { name: 'Mantener sesión iniciada' })
    expect(casilla).toBeChecked()
    await userEvent.click(screen.getByText('Mantener sesión iniciada'))
    expect(casilla).not.toBeChecked()
  })

  it('deshabilitado no cambia', async () => {
    render(<Checkbox label="No se puede" disabled />)
    const casilla = screen.getByRole('checkbox', { name: 'No se puede' })
    await userEvent.click(casilla)
    expect(casilla).not.toBeChecked()
  })
})
