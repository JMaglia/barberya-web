import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ServicioResponse } from '../../api/types'
import { authDuenio, json, problema, renderConRutas, simularFetch } from '../../test/renderConRutas'
import { ServiciosPage } from './ServiciosPage'

afterEach(() => vi.unstubAllGlobals())

const barba: ServicioResponse = {
  id: 1,
  nombre: 'Barba',
  descripcion: null,
  duracionMin: 20,
  precio: 5000,
  activo: true,
}
const corte: ServicioResponse = {
  id: 2,
  nombre: 'Corte',
  descripcion: 'Con lavado',
  duracionMin: 45,
  precio: 8500.5,
  activo: true,
}
const color: ServicioResponse = {
  id: 3,
  nombre: 'Color',
  descripcion: null,
  duracionMin: 90,
  precio: 20000,
  activo: false,
}
const SERVICIOS = [barba, corte, color]

type Responder = (url: string, body: unknown) => Response

/** GET devuelve la lista; cada mutación responde lo que diga el test (por defecto, éxito). */
function simularBackend({
  lista = SERVICIOS,
  post = (_, body) => json(201, { id: 10, descripcion: null, activo: true, ...(body as object) }),
  patch = (_, body) => json(200, { ...corte, ...(body as object) }),
  borrar = () => json(204),
  reactivar = () => json(200, { ...color, activo: true }),
}: {
  lista?: ServicioResponse[]
  post?: Responder
  patch?: Responder
  borrar?: Responder
  reactivar?: Responder
} = {}) {
  return simularFetch((url, metodo, body) => {
    if (!url.includes('/api/v1/servicios')) return json(404)
    if (metodo === 'GET') return json(200, lista)
    if (metodo === 'PATCH') return patch(url, body)
    if (metodo === 'DELETE') return borrar(url, body)
    if (url.endsWith('/reactivar')) return reactivar(url, body)
    return post(url, body)
  })
}

type FetchMock = ReturnType<typeof simularFetch>

function pedidos(fetchMock: FetchMock, metodo: string) {
  return fetchMock.mock.calls
    .filter(([, init]) => (init?.method ?? 'GET') === metodo)
    .map(([input, init]) => ({
      url: String(input),
      body: typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined,
    }))
}

function renderizar() {
  return renderConRutas(<ServiciosPage />, { ruta: '/panel/servicios', auth: authDuenio() })
}

/** Abre el modal de alta y devuelve el diálogo. */
async function abrirAlta() {
  await userEvent.click(await screen.findByRole('button', { name: 'Agregar servicio' }))
  return screen.getByRole('dialog', { name: 'Nuevo servicio' })
}

async function escribir(dialogo: HTMLElement, etiqueta: string, texto: string) {
  const campo = within(dialogo).getByLabelText(etiqueta)
  await userEvent.clear(campo)
  if (texto) {
    await userEvent.click(campo)
    await userEvent.paste(texto)
  }
}

async function llenar(
  dialogo: HTMLElement,
  { nombre = 'Corte y barba', duracion = '60', precio = '12000' } = {},
) {
  await escribir(dialogo, 'Nombre', nombre)
  await escribir(dialogo, 'Duración (minutos)', duracion)
  await escribir(dialogo, 'Precio', precio)
}

const enviar = (dialogo: HTMLElement, nombre = 'Agregar servicio') =>
  userEvent.click(within(dialogo).getByRole('button', { name: nombre }))

describe('ServiciosPage: carga', () => {
  it('lista activos e inactivos con duración, precio y su switch', async () => {
    const fetchMock = simularBackend()
    renderizar()

    expect(await screen.findByText('Corte')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Mis servicios' })).toBeInTheDocument()
    expect(screen.getByText('20 min · $ 5.000')).toBeInTheDocument()
    expect(screen.getByText('45 min · $ 8.500,50')).toBeInTheDocument()
    expect(screen.getByText('90 min · $ 20.000')).toBeInTheDocument()
    expect(screen.getByText('· Pausado')).toBeInTheDocument()
    expect(screen.getAllByText(/Pausado/)).toHaveLength(1)

    expect(screen.getByRole('switch', { name: 'Ofrecer Barba' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('switch', { name: 'Ofrecer Corte' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('switch', { name: 'Ofrecer Color' })).toHaveAttribute('aria-checked', 'false')
    expect(pedidos(fetchMock, 'GET').map((p) => p.url)).toEqual([
      expect.stringMatching(/\/api\/v1\/servicios\?incluirInactivos=true$/),
    ])
  })

  it('sin servicios muestra el estado vacío con el botón para agregar', async () => {
    simularBackend({ lista: [] })
    renderizar()

    expect(await screen.findByRole('heading', { name: 'Todavía no cargaste servicios' })).toBeInTheDocument()
    expect(await abrirAlta()).toBeInTheDocument()
  })

  it('si falla la carga, muestra el error y deja reintentar', async () => {
    let intentos = 0
    simularFetch(() => {
      intentos += 1
      return intentos === 1 ? problema(500, { detail: 'Se cayó el servidor' }) : json(200, SERVICIOS)
    })
    renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Se cayó el servidor')
    await userEvent.click(screen.getByRole('button', { name: 'Probá de nuevo' }))
    expect(await screen.findByText('Corte')).toBeInTheDocument()
  })
})

describe('ServiciosPage: formulario', () => {
  it.each([
    ['nombre vacío', { nombre: '' }, 'Ingresá el nombre del servicio'],
    ['nombre largo', { nombre: 'a'.repeat(81) }, 'El nombre puede tener hasta 80 caracteres'],
    ['duración vacía', { duracion: '' }, 'Ingresá la duración'],
    ['duración no múltiplo de 5', { duracion: '47' }, 'La duración tiene que ser múltiplo de 5'],
    ['duración corta', { duracion: '0' }, 'La duración va de 5 a 480 minutos'],
    ['duración larga', { duracion: '500' }, 'La duración va de 5 a 480 minutos'],
    ['precio vacío', { precio: '' }, 'Ingresá el precio'],
    ['precio cero', { precio: '0' }, 'El precio tiene que ser mayor a 0'],
    ['precio con 3 decimales', { precio: '10,555' }, 'El precio puede tener hasta 2 decimales'],
    ['precio que no es número', { precio: 'mil' }, 'El precio no es válido'],
  ])('rechaza %s sin pedir nada', async (_, datos, mensaje) => {
    const fetchMock = simularBackend()
    renderizar()
    const dialogo = await abrirAlta()
    await llenar(dialogo, datos)
    await enviar(dialogo)

    expect(await within(dialogo).findByText(mensaje)).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST')).toHaveLength(0)
  })

  it('crea un servicio (precio con coma y miles), cierra el modal y vuelve a pedir la lista', async () => {
    const fetchMock = simularBackend()
    renderizar()
    const dialogo = await abrirAlta()
    await llenar(dialogo, { nombre: '  Corte y barba ', duracion: '60', precio: '12.000,50' })
    await enviar(dialogo)

    expect(await screen.findByText('Agregamos Corte y barba')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST')).toEqual([
      {
        url: expect.stringMatching(/\/api\/v1\/servicios$/),
        body: { nombre: 'Corte y barba', duracionMin: 60, precio: 12000.5 },
      },
    ])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(pedidos(fetchMock, 'GET')).toHaveLength(2)
  })

  it('manda la descripción si la escribió', async () => {
    const fetchMock = simularBackend()
    renderizar()
    const dialogo = await abrirAlta()
    await llenar(dialogo)
    await escribir(dialogo, 'Descripción (opcional)', 'Con navaja')
    await enviar(dialogo)

    await screen.findByText('Agregamos Corte y barba')
    expect(pedidos(fetchMock, 'POST')[0].body).toEqual({
      nombre: 'Corte y barba',
      descripcion: 'Con navaja',
      duracionMin: 60,
      precio: 12000,
    })
  })

  it('409 al crear: el nombre está repetido, se marca en el campo', async () => {
    simularBackend({
      post: () =>
        problema(409, { title: 'Servicio repetido', detail: 'Ya tenés un servicio activo con ese nombre' }),
    })
    renderizar()
    const dialogo = await abrirAlta()
    await llenar(dialogo, { nombre: 'Corte' })
    await enviar(dialogo)

    expect(await within(dialogo).findByText('Ya tenés un servicio activo con ese nombre')).toBeInTheDocument()
    const nombre = within(dialogo).getByLabelText('Nombre')
    expect(nombre).toHaveAttribute('aria-invalid', 'true')
    expect(nombre).toHaveFocus()
    expect(within(dialogo).queryByRole('alert')).not.toBeInTheDocument()
  })

  it('400 con errores por campo: los marca', async () => {
    simularBackend({
      post: () =>
        problema(400, {
          detail: 'Revisá los datos ingresados',
          errores: { precio: 'El precio puede tener hasta 2 decimales' },
        }),
    })
    renderizar()
    const dialogo = await abrirAlta()
    await llenar(dialogo)
    await enviar(dialogo)

    expect(await within(dialogo).findByText('El precio puede tener hasta 2 decimales')).toBeInTheDocument()
    expect(within(dialogo).getByLabelText('Precio')).toHaveAttribute('aria-invalid', 'true')
  })

  it('edita: precarga el servicio y manda solo lo que cambió', async () => {
    const fetchMock = simularBackend()
    renderizar()
    await userEvent.click(await screen.findByRole('button', { name: /^Corte/ }))
    const dialogo = screen.getByRole('dialog', { name: 'Editar servicio' })

    expect(within(dialogo).getByLabelText('Nombre')).toHaveValue('Corte')
    expect(within(dialogo).getByLabelText('Descripción (opcional)')).toHaveValue('Con lavado')
    expect(within(dialogo).getByLabelText('Duración (minutos)')).toHaveValue('45')
    expect(within(dialogo).getByLabelText('Precio')).toHaveValue('8500,50')

    await escribir(dialogo, 'Precio', '9000')
    await escribir(dialogo, 'Descripción (opcional)', '')
    await enviar(dialogo, 'Guardar cambios')

    expect(await screen.findByText('Guardamos los cambios')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'PATCH')).toEqual([
      { url: expect.stringMatching(/\/api\/v1\/servicios\/2$/), body: { descripcion: '', precio: 9000 } },
    ])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('editar sin cambios no manda nada', async () => {
    const fetchMock = simularBackend()
    renderizar()
    await userEvent.click(await screen.findByRole('button', { name: /^Corte/ }))
    await enviar(screen.getByRole('dialog'), 'Guardar cambios')

    expect(await screen.findByText('No hay cambios para guardar')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'PATCH')).toHaveLength(0)
  })
})

describe('ServiciosPage: pausar y reactivar', () => {
  it('pausa un servicio activo', async () => {
    const fetchMock = simularBackend()
    renderizar()
    await userEvent.click(await screen.findByRole('switch', { name: 'Ofrecer Corte' }))

    expect(await screen.findByText('Pausamos Corte')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'DELETE').map((p) => p.url)).toEqual([
      expect.stringMatching(/\/api\/v1\/servicios\/2$/),
    ])
    expect(pedidos(fetchMock, 'GET')).toHaveLength(2)
  })

  it('reactiva un servicio pausado', async () => {
    const fetchMock = simularBackend()
    renderizar()
    await userEvent.click(await screen.findByRole('switch', { name: 'Ofrecer Color' }))

    expect(await screen.findByText('Color vuelve a estar disponible')).toBeInTheDocument()
    expect(pedidos(fetchMock, 'POST').map((p) => p.url)).toEqual([
      expect.stringMatching(/\/api\/v1\/servicios\/3\/reactivar$/),
    ])
  })

  it('409 al reactivar: avisa con el detail y el switch queda apagado', async () => {
    simularBackend({
      reactivar: () =>
        problema(409, { title: 'Servicio repetido', detail: 'Ya tenés un servicio activo con ese nombre' }),
    })
    renderizar()
    const interruptor = await screen.findByRole('switch', { name: 'Ofrecer Color' })
    await userEvent.click(interruptor)

    expect(await screen.findByText('Ya tenés un servicio activo con ese nombre')).toBeInTheDocument()
    expect(interruptor).toHaveAttribute('aria-checked', 'false')
    expect(interruptor).toBeEnabled()
  })
})
