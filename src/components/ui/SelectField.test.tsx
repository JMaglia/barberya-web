import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { SelectField } from './SelectField'

describe('SelectField', () => {
  it('asocia el label y deja elegir una opción', async () => {
    render(
      <SelectField label="Zona horaria" defaultValue="ba">
        <option value="ba">Buenos Aires</option>
        <option value="mza">Mendoza</option>
      </SelectField>,
    )
    const select = screen.getByLabelText('Zona horaria')
    expect(select).toHaveValue('ba')
    await userEvent.selectOptions(select, 'mza')
    expect(select).toHaveValue('mza')
  })

  it('muestra el hint o, si hay, el error', () => {
    const { rerender } = render(
      <SelectField label="Zona" hint="La de tu barbería">
        <option>Buenos Aires</option>
      </SelectField>,
    )
    expect(screen.getByLabelText('Zona')).toHaveAccessibleDescription('La de tu barbería')

    rerender(
      <SelectField label="Zona" hint="La de tu barbería" error="La zona horaria no es válida">
        <option>Buenos Aires</option>
      </SelectField>,
    )
    const select = screen.getByLabelText('Zona')
    expect(select).toHaveAttribute('aria-invalid', 'true')
    expect(select).toHaveAccessibleDescription('La zona horaria no es válida')
  })
})
