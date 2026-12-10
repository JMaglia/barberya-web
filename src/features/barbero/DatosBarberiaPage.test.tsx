import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BarberiaResponse } from '../../api/types'
import {
  authDuenio,
  barberiaDePrueba,
  json,
  problema,
  renderConRutas,
  rutaActual,
  simularFetch,
} from '../../test/renderConRutas'
import { DatosBarberiaPage } from './DatosBarberiaPage'

afterEach(() => vi.unstubAllGlobals())

type Responder = (metodo: string, body: unknown) => Response

/** GET devuelve la barbería; el PATCH lo decide cada test. */
function simularBackend(
  patch: Responder = (_, body) => json(200, { ...barberiaDePrueba, ...(body as object) }),
) {
  return simularFetch((url, metodo, body) => {
    if (!url.endsWith('/api/v1/barberia')) return json(404)
    return metodo === 'PATCH' ? patch(metodo, body) : json(200, barberiaDePrueba)
  })
}

function pedidosPatch(fetchMock: ReturnType<typeof simularFetch>) {
  return fetchMock.mock.calls
    .filter(([, init]) => init?.method === 'PATCH')
    .map(([, init]) => JSON.parse(String(init?.body)) as Partial<BarberiaResponse>)
}

function renderizar() {
  return renderConRutas(<DatosBarberiaPage />, { ruta: '/panel/configuracion/datos', auth: authDuenio() })
}

const campo = {
  nombre: () => screen.getByLabelText('Nombre de la barbería'),
  slug: () => screen.getByLabelText('Tu link'),
  telefono: () => screen.getByLabelText('Teléfono de la barbería'),
  direccion: () => screen.getByLabelText('Dirección (opcional)'),
  zona: () => screen.getByLabelText('Zona horaria'),
}
const guardar = () => userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

async function reemplazar(input: HTMLElement, texto: string) {
  await userEvent.clear(input)
  if (texto) await userEvent.type(input, texto)
}

describe('DatosBarberiaPage: carga y validaciones', () => {
  it('precarga los datos de la barbería', async () => {
    simularBackend()
    renderizar()
    expect(await screen.findByDisplayValue('Barbería Lucas')).toBe(campo.nombre())
    expect(campo.slug()).toHaveValue('barberia-lucas')
    expect(campo.telefono()).toHaveValue('11 5555 5555')
    expect(campo.direccion()).toHaveValue('')
    expect(campo.zona()).toHaveValue('America/Argentina/Buenos_Aires')
    expect(campo.slug()).toHaveAccessibleDescription(/el link viejo deja de andar/)
  })

  it('muestra la zona guardada aunque no esté en la lista', async () => {
    simularFetch(() => json(200, { ...barberiaDePrueba, zonaHoraria: 'America/Montevideo' }))
    renderizar()
    expect(await screen.findByLabelText('Zona horaria')).toHaveValue('America/Montevideo')
  })

  it.each([
    ['nombre vacío', 'nombre', '', 'Ingresá el nombre de la barbería'],
    [
      'link con mayúsculas',
      'slug',
      'Barberia Lucas',
      'El link solo puede tener minúsculas, números y guiones',
    ],
    ['link reservado', 'slug', 'panel', 'Ese link no está disponible'],
    ['link corto', 'slug', 'ab', 'El link tiene que tener entre 3 y 50 caracteres'],
    ['teléfono inválido', 'telefono', '12ab', 'El teléfono no es válido'],
  ] as const)('rechaza %s sin pedir nada', async (_, nombre, valor, mensaje) => {
    const fetchMock = simularBackend()
    renderizar()
    await reemplazar(await screen.findByLabelText(etiqueta(nombre)), valor)
    await guardar()
    expect(await screen.findByText(mensaje)).toBeInTheDocument()
    expect(pedidosPatch(fetchMock)).toHaveLength(0)
  })

  it('sin cambios no manda nada', async () => {
    const fetchMock = simularBackend()
    renderizar()
    await screen.findByDisplayValue('Barbería Lucas')
    await guardar()
    expect(await screen.findByText('No hay cambios para guardar')).toBeInTheDocument()
    expect(pedidosPatch(fetchMock)).toHaveLength(0)
  })
})

function etiqueta(nombre: 'nombre' | 'slug' | 'telefono') {
  return { nombre: 'Nombre de la barbería', slug: 'Tu link', telefono: 'Teléfono de la barbería' }[nombre]
}

describe('DatosBarberiaPage: guardar', () => {
  it('manda solo lo que cambió y vuelve a Ajustes', async () => {
    const fetchMock = simularBackend()
    renderizar()
    await reemplazar(await screen.findByLabelText('Nombre de la barbería'), 'Lucas Barber')
    await userEvent.type(campo.direccion(), 'Av. Rivadavia 5000')
    await userEvent.selectOptions(campo.zona(), 'America/Argentina/Cordoba')
    await guardar()

    expect(await rutaActual()).toBe('/panel/configuracion')
    expect(pedidosPatch(fetchMock)).toEqual([
      { nombre: 'Lucas Barber', direccion: 'Av. Rivadavia 5000', zonaHoraria: 'America/Argentina/Cordoba' },
    ])
    expect(screen.getByText('Guardamos los cambios')).toBeInTheDocument()
  })

  it('si cambia el link pide confirmación; cancelando no manda nada', async () => {
    const fetchMock = simularBackend()
    renderizar()
    await reemplazar(await screen.findByLabelText('Tu link'), 'lucas')
    await guardar()

    const dialogo = await screen.findByRole('dialog', { name: '¿Cambiás tu link?' })
    expect(dialogo).toHaveTextContent(`${window.location.host}/barberia-lucas va a dejar de andar`)
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(pedidosPatch(fetchMock)).toHaveLength(0)
  })

  it('confirmando el cambio de link, lo guarda', async () => {
    const fetchMock = simularBackend()
    renderizar()
    await reemplazar(await screen.findByLabelText('Tu link'), 'lucas')
    await guardar()
    await userEvent.click(await screen.findByRole('button', { name: 'Cambiar link' }))

    expect(await rutaActual()).toBe('/panel/configuracion')
    expect(pedidosPatch(fetchMock)).toEqual([{ slug: 'lucas' }])
  })

  it('409: el link está en uso, se marca en el campo', async () => {
    simularBackend(() => problema(409, { title: 'Link no disponible', detail: 'Ese link ya está en uso' }))
    renderizar()
    await reemplazar(await screen.findByLabelText('Tu link'), 'otra-barberia')
    await guardar()
    await userEvent.click(await screen.findByRole('button', { name: 'Cambiar link' }))

    expect(await screen.findByText('Ese link ya está en uso')).toBeInTheDocument()
    expect(campo.slug()).toHaveAttribute('aria-invalid', 'true')
    expect(campo.slug()).toHaveFocus()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('400 con errores por campo: los marca', async () => {
    simularBackend(() =>
      problema(400, {
        title: 'Datos inválidos',
        detail: 'Revisá los datos ingresados',
        errores: { telefono: 'El celular no es válido' },
      }),
    )
    renderizar()
    await reemplazar(await screen.findByLabelText('Teléfono de la barbería'), '11 4444 4444')
    await guardar()

    expect(await screen.findByText('El celular no es válido')).toBeInTheDocument()
    expect(campo.telefono()).toHaveAttribute('aria-invalid', 'true')
  })

  it('otro error: muestra el detail', async () => {
    simularBackend(() => problema(500, { detail: 'Algo salió mal. Probá de nuevo en un rato.' }))
    renderizar()
    await reemplazar(await screen.findByLabelText('Nombre de la barbería'), 'Lucas Barber')
    await guardar()
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal. Probá de nuevo en un rato.')
  })
})
