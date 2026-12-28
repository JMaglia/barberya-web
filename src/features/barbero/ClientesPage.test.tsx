import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ClienteListadoResponse } from '../../api/types'
import { authDuenio, json, problema, renderConRutas, rutaActual } from '../../test/renderConRutas'
import { pedidosBuscar } from './agendaDePrueba'
import { ClientesPage } from './ClientesPage'
import { AHORA, cuerpos, listadoDePrueba, pagina, pedidos, simularClientes } from './clientesDePrueba'

// Solo se fija Date (jueves 10/12, 09:00 en Buenos Aires): los timers siguen siendo reales (debounce, toasts).
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AHORA)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function renderizar(ruta = '/panel/clientes') {
  return renderConRutas(<ClientesPage />, { ruta, path: '/panel/clientes', auth: authDuenio() })
}

const lista = () => screen.findByRole('list', { name: 'Clientes' })

describe('ClientesPage: lista', () => {
  it('muestra el total y cada cliente con sus visitas, con link a la ficha', async () => {
    simularClientes()
    renderizar()

    const filas = within(await lista()).getAllByRole('link')
    expect(filas).toHaveLength(2)
    expect(filas[0]).toHaveTextContent('Juan Pérez')
    expect(filas[0]).toHaveTextContent('10 visitas · hace 13 días')
    expect(filas[0]).toHaveAttribute('href', '/panel/clientes/5')
    expect(filas[1]).toHaveTextContent('Ana Gómez')
    expect(filas[1]).toHaveTextContent('Sin visitas todavía')
    expect(screen.getByText('Clientes totales').parentElement).toHaveTextContent('2')
  })

  it('separa las visitas y la última visita, para las columnas de compu, sin repetirlas', async () => {
    simularClientes()
    renderizar()

    const [juan, ana] = within(await lista()).getAllByRole('link')
    expect(within(juan).getByText('10 visitas')).toBeInTheDocument()
    expect(within(juan).getByText('hace 13 días')).toBeInTheDocument()
    expect(within(ana).getByText('Sin visitas todavía')).toHaveClass('lg:col-span-2')
    // Los títulos de las columnas son decorativos.
    expect(screen.getByText('Última visita').closest('[aria-hidden]')).not.toBeNull()
  })

  it('"Ver más" pide la página siguiente y la suma a la lista', async () => {
    const tercero: ClienteListadoResponse = { ...listadoDePrueba[1], id: 8, nombre: 'Pedro Ruiz' }
    const fetchMock = simularClientes({
      lista: (_activos, numero) =>
        json(200, numero === 0 ? pagina(listadoDePrueba, 0, 2, 3) : pagina([tercero], 1, 2, 3)),
    })
    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: 'Ver más' }))

    expect(await screen.findByText('Pedro Ruiz')).toBeInTheDocument()
    expect(within(await lista()).getAllByRole('link')).toHaveLength(3)
    expect(screen.queryByRole('button', { name: 'Ver más' })).not.toBeInTheDocument()
    expect(pedidos(fetchMock)).toContain('GET /api/v1/clientes?activos=true&page=1&size=20')
  })

  it('sin clientes muestra el vacío (EV2) con el botón para cargar uno', async () => {
    simularClientes({ lista: () => json(200, pagina([], 0, 0)) })
    renderizar()

    expect(await screen.findByText('Todavía no tenés clientes')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cargar cliente' }))
    expect(screen.getByRole('dialog', { name: 'Nuevo cliente' })).toBeInTheDocument()
  })

  it('si falla la carga, deja reintentar', async () => {
    simularClientes({ lista: () => problema(500, { detail: 'Se cayó algo' }) })
    renderizar()

    expect(await screen.findByText('Se cayó algo')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Probá de nuevo' })).toBeInTheDocument()
  })

  it('"Ver clientes dados de baja" pide las fichas inactivas', async () => {
    const fetchMock = simularClientes()
    renderizar()

    await userEvent.click(await screen.findByRole('link', { name: 'Ver clientes dados de baja' }))

    expect(await screen.findByRole('heading', { name: 'Clientes dados de baja' })).toBeInTheDocument()
    await waitFor(() =>
      expect(pedidos(fetchMock)).toContain('GET /api/v1/clientes?activos=false&page=0&size=20'),
    )
    // Con las inactivas no hay buscador ni alta (la búsqueda del backend es solo de activas).
    expect(screen.queryByLabelText('Buscar cliente')).not.toBeInTheDocument()
  })
})

describe('ClientesPage: búsqueda', () => {
  it('busca desde 2 caracteres con debounce (un solo pedido) y muestra nombre y teléfono', async () => {
    const fetchMock = simularClientes()
    renderizar()
    await lista()

    await userEvent.type(screen.getByLabelText('Buscar cliente'), 'juan')

    const encontrados = await screen.findByRole('list', { name: 'Clientes encontrados' })
    const filas = within(encontrados).getAllByRole('link')
    expect(filas).toHaveLength(1)
    expect(filas[0]).toHaveTextContent('Juan Pérez')
    expect(filas[0]).toHaveTextContent('11 5555-5555')
    expect(filas[0]).toHaveAttribute('href', '/panel/clientes/5')
    // Escribió 4 letras seguidas: el debounce manda una sola búsqueda, con el texto completo.
    expect(pedidosBuscar(fetchMock)).toEqual(['juan'])
  })

  it('con menos de 2 caracteres vuelve a la lista', async () => {
    const fetchMock = simularClientes()
    renderizar()
    await lista()

    const buscar = screen.getByLabelText('Buscar cliente')
    await userEvent.type(buscar, 'ju')
    expect(await screen.findByRole('list', { name: 'Clientes encontrados' })).toBeInTheDocument()

    await userEvent.type(buscar, '{backspace}')
    expect(await lista()).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Clientes encontrados' })).not.toBeInTheDocument()
    expect(pedidosBuscar(fetchMock)).toEqual(['ju'])
  })

  it('sin resultados lo dice', async () => {
    simularClientes()
    renderizar()
    await lista()

    await userEvent.type(screen.getByLabelText('Buscar cliente'), 'zoe')

    expect(await screen.findByText('No encontramos clientes con “zoe”.')).toBeInTheDocument()
  })
})

describe('ClientesPage: nuevo cliente', () => {
  async function abrirNuevo() {
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo cliente' }))
    return screen.getByRole('dialog', { name: 'Nuevo cliente' })
  }

  it('el celular es obligatorio: sin él no manda nada', async () => {
    const fetchMock = simularClientes()
    renderizar()
    const dialogo = await abrirNuevo()

    await userEvent.type(within(dialogo).getByLabelText('Nombre y apellido'), 'Zoe Díaz')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Agregar cliente' }))

    expect(await within(dialogo).findByText('Ingresá el celular del cliente')).toBeInTheDocument()
    expect(cuerpos(fetchMock, 'POST')).toEqual([])
  })

  it('crea la ficha (sin los opcionales vacíos) y va a la ficha nueva', async () => {
    const fetchMock = simularClientes()
    renderizar()
    const dialogo = await abrirNuevo()

    await userEvent.type(within(dialogo).getByLabelText('Nombre y apellido'), ' Zoe Díaz ')
    await userEvent.type(within(dialogo).getByLabelText('Celular'), '11 4444-3333')
    await userEvent.type(within(dialogo).getByLabelText('Notas (opcional)'), 'Viene con el hijo')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Agregar cliente' }))

    expect(await rutaActual()).toBe('/panel/clientes/7')
    expect(cuerpos(fetchMock, 'POST')).toEqual([
      { nombre: 'Zoe Díaz', telefono: '11 4444-3333', notas: 'Viene con el hijo' },
    ])
  })

  it('marca los campos con los errores del backend', async () => {
    simularClientes({
      crear: () =>
        problema(400, {
          detail: 'Revisá los datos ingresados',
          errores: { telefono: 'El celular no es válido' },
        }),
    })
    renderizar()
    const dialogo = await abrirNuevo()

    await userEvent.type(within(dialogo).getByLabelText('Nombre y apellido'), 'Zoe Díaz')
    await userEvent.type(within(dialogo).getByLabelText('Celular'), '11 4444-3333')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Agregar cliente' }))

    expect(await within(dialogo).findByText('El celular no es válido')).toBeInTheDocument()
    expect(within(dialogo).getByLabelText('Celular')).toHaveAttribute('aria-invalid', 'true')
  })

  it('un 429 deshabilita el reintento hasta que pasa la espera', async () => {
    simularClientes({
      crear: () =>
        problema(
          429,
          { detail: 'Demasiados intentos', codigo: 'DEMASIADOS_INTENTOS' },
          { 'Retry-After': '90' },
        ),
    })
    renderizar()
    const dialogo = await abrirNuevo()

    await userEvent.type(within(dialogo).getByLabelText('Nombre y apellido'), 'Zoe Díaz')
    await userEvent.type(within(dialogo).getByLabelText('Celular'), '11 4444-3333')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Agregar cliente' }))

    expect(await within(dialogo).findByRole('button', { name: 'Probá de nuevo en 1:30' })).toBeDisabled()
  })
})
