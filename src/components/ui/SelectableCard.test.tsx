import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { SelectableCard } from './SelectableCard'
import { SelectableCardGroup } from './SelectableCardGroup'
import { describe, expect, it } from 'vitest'

function Barberos({ inicial = null }: { inicial?: string | null }) {
  const [valor, setValor] = useState<string | null>(inicial)
  return (
    <SelectableCardGroup label="Elegí barbero" value={valor} onChange={setValor}>
      <SelectableCard value="ramon" title="Ramón" />
      <SelectableCard value="nico" title="Nico" disabled />
      <SelectableCard value="lucas" title="Lucas" />
    </SelectableCardGroup>
  )
}

const radio = (nombre: string) => screen.getByRole('radio', { name: nombre })

describe('SelectableCard', () => {
  it('elige con click y no deja elegir una deshabilitada', async () => {
    render(<Barberos />)
    expect(screen.getByRole('radiogroup', { name: 'Elegí barbero' })).toBeInTheDocument()

    await userEvent.click(radio('Lucas'))
    expect(radio('Lucas')).toHaveAttribute('aria-checked', 'true')
    expect(radio('Ramón')).toHaveAttribute('aria-checked', 'false')

    await userEvent.click(radio('Nico'))
    expect(radio('Nico')).toHaveAttribute('aria-checked', 'false')
    expect(radio('Lucas')).toHaveAttribute('aria-checked', 'true')
  })

  it('se maneja con teclado: Tab entra, las flechas eligen y saltean la deshabilitada', async () => {
    render(<Barberos />)
    await userEvent.tab()
    expect(radio('Ramón')).toHaveFocus()

    await userEvent.keyboard(' ')
    expect(radio('Ramón')).toHaveAttribute('aria-checked', 'true')

    await userEvent.keyboard('{ArrowDown}')
    expect(radio('Lucas')).toHaveFocus()
    expect(radio('Lucas')).toHaveAttribute('aria-checked', 'true')
    expect(radio('Nico')).toHaveAttribute('aria-checked', 'false')

    await userEvent.keyboard('{ArrowDown}')
    expect(radio('Ramón')).toHaveFocus()
    expect(radio('Ramón')).toHaveAttribute('aria-checked', 'true')

    await userEvent.keyboard('{ArrowUp}')
    expect(radio('Lucas')).toHaveAttribute('aria-checked', 'true')
  })

  it('Tab entra directo a la elegida', async () => {
    render(<Barberos inicial="lucas" />)
    await userEvent.tab()
    expect(radio('Lucas')).toHaveFocus()
  })
})
