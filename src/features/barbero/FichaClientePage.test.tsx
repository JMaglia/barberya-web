import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authDuenio, json, problema, renderConRutas, rutaActual } from '../../test/renderConRutas'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { AHORA, cuerpos, fichaJuan, pedidos, simularClientes } from './clientesDePrueba'
import { FichaClientePage } from './FichaClientePage'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AHORA)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function renderizar(ruta = '/panel/clientes/5') {
  return renderConRutas(<FichaClientePage />, { ruta, path: '/panel/clientes/:id', auth: authDuenio() })
}

const nombre = () => screen.findByRole('heading', { name: 'Juan Pérez' })

describe('FichaClientePage: datos', () => {
  it('muestra los datos, el resumen, el próximo turno y los últimos cortes', async () => {
    const fetchMock = simularClientes()
    renderizar()

    await nombre()
    expect(screen.getByText('Todo sobre Juan Pérez')).toBeInTheDocument()
    expect(screen.getByText('11 5555-5555')).toBeInTheDocument()
    expect(screen.getByText('10 visitas · desde octubre 2025')).toBeInTheDocument()

    expect(screen.getByText('Cortes').nextElementSibling).toHaveTextContent('10')
    // textContent: toHaveTextContent normaliza el espacio duro que pone Intl entre "$" y el número.
    expect(screen.getByText('Gastó').nextElementSibling?.textContent).toBe(formatoPrecio(95000))
    expect(screen.getByText('Último').nextElementSibling).toHaveTextContent('vie 27 nov')

    // El confirmado futuro más cercano (15/12), con link al día en la agenda.
    expect(await screen.findByRole('link', { name: /^Próximo turno: Corte, mar 15 dic, 10:00/ })).toHaveAttribute(
      'href',
      '/panel/agenda?dia=2026-12-15',
    )
    const cortes = within(screen.getByRole('list', { name: 'Últimos cortes' })).getAllByRole('listitem')
    expect(cortes.map((c) => c.textContent)).toEqual([
      'vie 27 nov · Corte',
      'jue 1 oct · Barba',
      'lun 1 dic · Corte',
    ])
    expect(screen.getByRole('link', { name: 'Ver historial' })).toHaveAttribute(
      'href',
      '/panel/clientes/5/historial',
    )
    expect(screen.getByRole('link', { name: 'Reservar turno' })).toHaveAttribute(
      'href',
      '/panel/agenda/nuevo?cliente=5',
    )
    expect(pedidos(fetchMock)).toContain('GET /api/v1/clientes/5/turnos?page=0&size=20')
  })

  it('el botón de WhatsApp abre wa.me con el celular y un saludo', async () => {
    simularClientes()
    renderizar()
    await nombre()

    const whatsapp = await screen.findByRole('link', { name: 'WhatsApp' })
    const href = whatsapp.getAttribute('href') ?? ''
    expect(href.startsWith('https://wa.me/5491155555555?text=')).toBe(true)
    expect(decodeURIComponent(href.split('text=')[1])).toBe('Hola Juan, te escribo de Barbería Lucas.')
    expect(whatsapp).toHaveAttribute('target', '_blank')
  })

  it('sin celular no hay WhatsApp', async () => {
    simularClientes({ ficha: () => json(200, fichaJuan({ telefono: null })) })
    renderizar()
    await nombre()

    expect(screen.getByRole('link', { name: 'Reservar turno' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'WhatsApp' })).not.toBeInTheDocument()
  })

  it('404 (no existe o es de otra barbería): "No encontramos ese cliente"', async () => {
    simularClientes({
      ficha: () => problema(404, { title: 'No encontrado', detail: 'No encontramos ese cliente' }),
    })
    renderizar()

    expect(await screen.findByRole('heading', { name: 'No encontramos ese cliente' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir a mis clientes' })).toHaveAttribute('href', '/panel/clientes')
  })

  it('un id que no es número no pide nada y muestra "No encontramos ese cliente"', async () => {
    const fetchMock = simularClientes()
    renderizar('/panel/clientes/abc')

    expect(await screen.findByRole('heading', { name: 'No encontramos ese cliente' })).toBeInTheDocument()
    expect(pedidos(fetchMock).filter((p) => p.includes('/clientes'))).toEqual([])
  })
})

describe('FichaClientePage: notas', () => {
  it('guarda solo las notas (PATCH) y relee la ficha', async () => {
    const fetchMock = simularClientes()
    renderizar()
    await nombre()

    const notas = screen.getByLabelText('Notas')
    expect(notas).toHaveValue('Degradado bajo')
    await userEvent.clear(notas)
    await userEvent.type(notas, 'Degradado bajo, con barba')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar notas' }))

    expect(await screen.findByText('Guardamos las notas')).toBeInTheDocument()
    expect(cuerpos(fetchMock, 'PATCH')).toEqual([{ notas: 'Degradado bajo, con barba' }])
    expect(pedidos(fetchMock)).toContain('PATCH /api/v1/clientes/5')
    // Invalidó lo de clientes: la ficha se vuelve a pedir.
    await waitFor(() =>
      expect(pedidos(fetchMock).filter((p) => p === 'GET /api/v1/clientes/5')).toHaveLength(2),
    )
    expect(screen.getByRole('button', { name: 'Guardar notas' })).toBeDisabled()
  })

  it('marca el campo con el error del backend', async () => {
    simularClientes({
      actualizar: () =>
        problema(400, {
          detail: 'Revisá los datos ingresados',
          errores: { notas: 'Las notas pueden tener hasta 1000 caracteres' },
        }),
    })
    renderizar()
    await nombre()

    await userEvent.type(screen.getByLabelText('Notas'), '!')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar notas' }))

    expect(await screen.findByText('Las notas pueden tener hasta 1000 caracteres')).toBeInTheDocument()
    expect(screen.getByLabelText('Notas')).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('FichaClientePage: editar', () => {
  it('manda solo lo que cambió', async () => {
    const fetchMock = simularClientes()
    renderizar()
    await nombre()

    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    const dialogo = screen.getByRole('dialog', { name: 'Editar cliente' })
    const mail = within(dialogo).getByLabelText('Mail (opcional)')
    expect(within(dialogo).queryByLabelText('Notas (opcional)')).not.toBeInTheDocument()
    await userEvent.clear(mail)
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Guardamos los cambios')).toBeInTheDocument()
    // El mail vacío se manda como "" para que el backend lo borre.
    expect(cuerpos(fetchMock, 'PATCH')).toEqual([{ email: '' }])
  })

  it('el celular es obligatorio también al editar', async () => {
    const fetchMock = simularClientes()
    renderizar()
    await nombre()

    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    const dialogo = screen.getByRole('dialog', { name: 'Editar cliente' })
    await userEvent.clear(within(dialogo).getByLabelText('Celular'))
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar cambios' }))

    expect(await within(dialogo).findByText('Ingresá el celular del cliente')).toBeInTheDocument()
    expect(cuerpos(fetchMock, 'PATCH')).toEqual([])
  })
})

describe('FichaClientePage: baja', () => {
  it('"Eliminar cliente" pide confirmación, da de baja y vuelve a la lista', async () => {
    const fetchMock = simularClientes()
    renderizar()
    await nombre()

    await userEvent.click(screen.getByRole('button', { name: 'Eliminar cliente' }))
    const dialogo = screen.getByRole('dialog', { name: '¿Eliminar a Juan Pérez?' })
    expect(pedidos(fetchMock)).not.toContain('DELETE /api/v1/clientes/5')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Sí, eliminar' }))

    expect(await rutaActual()).toBe('/panel/clientes')
    expect(pedidos(fetchMock)).toContain('DELETE /api/v1/clientes/5')
  })

  it('una ficha dada de baja se puede reactivar (y no ofrece reservar)', async () => {
    const fetchMock = simularClientes({ ficha: () => json(200, fichaJuan({ activo: false })) })
    renderizar()
    await nombre()

    expect(screen.getByText('Dado de baja')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Reservar turno' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Eliminar cliente' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reactivar cliente' }))

    expect(await screen.findByText('Juan Pérez vuelve a estar en tus clientes')).toBeInTheDocument()
    expect(pedidos(fetchMock)).toContain('POST /api/v1/clientes/5/reactivar')
  })
})
