import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderConRutas } from '../../test/renderConRutas'
import { FormularioGastoFijo } from './FormularioGastoFijo'
import { fijoLuz, pedidos, simularGastos } from './gastosDePrueba'

afterEach(() => vi.unstubAllGlobals())

const chip = (nombre: string) =>
  within(screen.getByRole('group', { name: 'Categoría del gasto fijo' })).getByRole('button', {
    name: nombre,
  })

describe('FormularioGastoFijo: categorías', () => {
  it('arranca en "Otro"; elegir una completa el concepto y manda el mismo pedido de siempre', async () => {
    const fetchMock = simularGastos()
    const onGuardado = vi.fn()
    renderConRutas(<FormularioGastoFijo fijo={null} onGuardado={onGuardado} />, { ruta: '/x' })
    expect(chip('Otro')).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(chip('Agua'))
    expect(chip('Agua')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Concepto')).toHaveValue('Agua')
    await userEvent.type(screen.getByLabelText('Monto'), '5.000')
    await userEvent.type(screen.getByLabelText('Día del mes'), '10')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar gasto fijo' }))

    await vi.waitFor(() => expect(onGuardado).toHaveBeenCalled())
    expect(pedidos(fetchMock, 'POST').map((p) => p.body)).toEqual([
      { concepto: 'Agua', monto: 5000, diaDelMes: 10 },
    ])
  })

  it('escribir el concepto marca la categoría; "Otro" lo vacía para escribir', async () => {
    simularGastos()
    renderConRutas(<FormularioGastoFijo fijo={null} onGuardado={vi.fn()} />, { ruta: '/x' })

    await userEvent.type(screen.getByLabelText('Concepto'), 'Luz del local')
    expect(chip('Luz')).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(chip('Luz'))
    expect(screen.getByLabelText('Concepto')).toHaveValue('Luz del local')
    await userEvent.click(chip('Otro'))
    expect(screen.getByLabelText('Concepto')).toHaveValue('')
    expect(screen.getByLabelText('Concepto')).toHaveFocus()
  })

  it('al editar no hay chips', () => {
    simularGastos()
    renderConRutas(<FormularioGastoFijo fijo={fijoLuz} onGuardado={vi.fn()} />, { ruta: '/x' })
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
  })
})
