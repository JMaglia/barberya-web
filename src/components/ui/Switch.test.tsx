import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Switch } from './Switch'

function SwitchConEstado({ inicial = false }: { inicial?: boolean }) {
  const [prendido, setPrendido] = useState(inicial)
  return <Switch label="Tomar reservas" checked={prendido} onCheckedChange={setPrendido} />
}

describe('Switch', () => {
  it('es un switch con su estado en aria-checked', async () => {
    render(<SwitchConEstado />)
    const interruptor = screen.getByRole('switch', { name: 'Tomar reservas' })
    expect(interruptor).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(interruptor)
    expect(interruptor).toHaveAttribute('aria-checked', 'true')
  })

  it('tocando el texto también cambia', async () => {
    render(<SwitchConEstado inicial />)
    await userEvent.click(screen.getByText('Tomar reservas'))
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false')
  })

  it('avisa el valor nuevo', async () => {
    const onCheckedChange = vi.fn()
    render(<Switch label="Tomar reservas" checked onCheckedChange={onCheckedChange} />)
    await userEvent.click(screen.getByRole('switch'))
    expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(false)
  })

  it('deshabilitado no cambia', async () => {
    const onCheckedChange = vi.fn()
    render(<Switch label="No se puede" checked={false} onCheckedChange={onCheckedChange} disabled />)
    await userEvent.click(screen.getByRole('switch'))
    expect(onCheckedChange).not.toHaveBeenCalled()
  })

  it('con el texto oculto conserva el nombre accesible', () => {
    render(<Switch label="Ofrecer Corte" hideLabel checked onCheckedChange={() => {}} />)
    expect(screen.getByRole('switch', { name: 'Ofrecer Corte' })).toBeInTheDocument()
    expect(screen.getByText('Ofrecer Corte')).toHaveClass('sr-only')
  })
})
