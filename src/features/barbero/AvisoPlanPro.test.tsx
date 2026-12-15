import { screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  authDuenio,
  barberiaDePrueba,
  json,
  problema,
  renderConRutas,
  simularFetch,
} from '../../test/renderConRutas'
import { CategoriasGastoPage } from './CategoriasGastoPage'
import { EstadisticasPage } from './EstadisticasPage'
import { GastosPage } from './GastosPage'
import { HistorialProveedorPage } from './HistorialProveedorPage'
import { NuevoGastoPage } from './NuevoGastoPage'
import { ProveedoresPage } from './ProveedoresPage'

afterEach(() => vi.unstubAllGlobals())

const DE_PRO = /\/api\/v1\/(gastos|gastos-fijos|proveedores|categorias-gasto|estadisticas\/mes)\b/

/** Backend de una barbería en plan Básico: 403 en todo lo de Pro. */
function simularBasico(extra: Record<string, unknown> = { codigo: 'PLAN_INSUFICIENTE' }) {
  return simularFetch((url) => {
    if (url.endsWith('/api/v1/barberia')) return json(200, barberiaDePrueba)
    if (DE_PRO.test(url)) return problema(403, { detail: 'Esta función es del plan Pro', ...extra })
    return json(404)
  })
}

const PROVEEDOR = '/panel/configuracion/proveedores/:id'

/** Pantalla, ruta, patrón de la ruta y un botón o link que también daría 403. */
const PANTALLAS: [string, ReactNode, string, string, string | null][] = [
  ['Gastos variables', <GastosPage />, '/panel/gastos', '/panel/gastos', 'Registrar gasto'],
  ['Gastos fijos', <GastosPage />, '/panel/gastos?tipo=fijos', '/panel/gastos', 'Registrar gasto'],
  ['Nuevo gasto', <NuevoGastoPage />, '/panel/gastos/nuevo', '/panel/gastos/nuevo', 'Guardar gasto'],
  [
    'Nuevo gasto fijo',
    <NuevoGastoPage />,
    '/panel/gastos/nuevo?tipo=fijo',
    '/panel/gastos/nuevo',
    'Guardar gasto fijo',
  ],
  ['Proveedores', <ProveedoresPage />, '/panel/proveedores', '/panel/proveedores', 'Nuevo proveedor'],
  ['Compras al proveedor', <HistorialProveedorPage />, '/panel/configuracion/proveedores/7', PROVEEDOR, null],
  [
    'Categorías de gastos',
    <CategoriasGastoPage />,
    '/panel/categorias',
    '/panel/categorias',
    'Agregar categoría',
  ],
  ['Estadísticas', <EstadisticasPage />, '/panel/estadisticas', '/panel/estadisticas', null],
]

describe('403 PLAN_INSUFICIENTE', () => {
  it.each(PANTALLAS)(
    '%s: avisa que es del plan Pro y lleva a los planes',
    async (_, pantalla, ruta, path, accion) => {
      simularBasico()
      renderConRutas(pantalla, { ruta, path, auth: authDuenio() })

      await screen.findByRole('heading', { name: 'Esta función es del plan Pro' })
      // En los fijos puede llegar antes el 403 de la pestaña: se espera a que el aviso ocupe toda la pantalla.
      if (accion) await waitFor(() => expect(screen.queryByText(accion)).not.toBeInTheDocument())
      expect(screen.getByRole('heading', { name: 'Esta función es del plan Pro' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Ver planes' })).toHaveAttribute('href', '/panel/plan/elegir')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Probá de nuevo' })).not.toBeInTheDocument()
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    },
  )

  it.each([
    ['Gastos', <GastosPage />, '/panel/gastos'],
    ['Estadísticas', <EstadisticasPage />, '/panel/estadisticas'],
  ])('%s: un 403 con otro motivo sigue siendo un error de carga', async (_, pantalla, ruta) => {
    simularBasico({ codigo: undefined, detail: 'No tenés permiso' })
    renderConRutas(pantalla, { ruta, auth: authDuenio() })

    expect(await screen.findByRole('alert')).toHaveTextContent('No tenés permiso')
    expect(screen.queryByRole('link', { name: 'Ver planes' })).not.toBeInTheDocument()
  })
})
