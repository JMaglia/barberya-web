import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { AppShell } from './AppShell'

const clases = (elemento: ReactElement) =>
  [...(render(elemento).container.firstElementChild?.classList ?? [])].sort()

describe('AppShell', () => {
  it('sin variant: toda la pantalla y columna de 480px, también en compu', () => {
    expect(clases(<AppShell>Hola</AppShell>)).toEqual(
      [
        'mx-auto',
        'flex',
        'min-h-dvh',
        'w-full',
        'max-w-[480px]',
        'flex-col',
        'pt-[max(12px,env(safe-area-inset-top))]',
        'pr-[max(20px,env(safe-area-inset-right))]',
        'pl-[max(20px,env(safe-area-inset-left))]',
        'pb-[max(24px,env(safe-area-inset-bottom))]',
      ].sort(),
    )
  })

  it('panel: en el celular, igual que sin variant; desde lg, al lado del menú y sin tope de ancho', () => {
    const app = clases(<AppShell>Hola</AppShell>)
    const panel = clases(<AppShell variant="panel">Hola</AppShell>)
    expect(panel.filter((clase) => !clase.startsWith('lg:'))).toEqual(app)
    expect(panel).toEqual(expect.arrayContaining(['lg:max-w-none', 'lg:px-9']))
  })

  it('page: ocupa el alto que deja el encabezado y se ensancha desde lg', () => {
    const page = clases(<AppShell variant="page">Hola</AppShell>)
    expect(page).toContain('flex-1')
    expect(page).not.toContain('min-h-dvh')
    expect(page).toEqual(expect.arrayContaining(['max-w-[480px]', 'lg:max-w-[1088px]']))
  })
})
