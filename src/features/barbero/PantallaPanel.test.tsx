import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderConRutas } from '../../test/renderConRutas'
import { PantallaPanel } from './PantallaPanel'

const clasesDe = (ancho?: 'ancho' | 'medio' | 'angosto') => {
  renderConRutas(<PantallaPanel titulo="Hola" ancho={ancho} />, { ruta: '/x' })
  return screen.getByRole('heading', { name: 'Hola' }).closest('section')
}

describe('PantallaPanel: ancho en compu', () => {
  it.each([
    ['ancho', 'lg:max-w-[1120px]'],
    ['medio', 'lg:max-w-[760px]'],
    ['angosto', 'lg:max-w-[640px]'],
    [undefined, 'lg:max-w-[640px]'],
  ] as const)('%s: %s', (ancho, clase) => {
    expect(clasesDe(ancho)).toHaveClass(clase)
  })
})
