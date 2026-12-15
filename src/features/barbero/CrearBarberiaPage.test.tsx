import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BarberiaCreadaResponse, MeResponse, TokenResponse } from '../../api/types'
import {
  authFalso,
  json,
  problema,
  renderConRutas,
  rutaActual,
  simularFetch,
  urlsPedidas,
  usuarioDePrueba,
} from '../../test/renderConRutas'
import { CrearBarberiaPage } from './CrearBarberiaPage'

afterEach(() => vi.unstubAllGlobals())

const tokenDuenio: TokenResponse = {
  accessToken: 'token-con-barberia',
  tipo: 'Bearer',
  expiraEnSegundos: 900,
}

const respuesta: BarberiaCreadaResponse = {
  barberia: {
    id: 9,
    nombre: 'Barbería Lucas',
    slug: 'barberia-lucas',
    telefono: '11 5555 5555',
    direccion: null,
    zonaHoraria: 'America/Argentina/Cordoba',
    cancelarHastaHoras: 2,
    reservaMaxDias: 30,
    reservaMinMinutos: 60,
    pausaEntreTurnosMin: 0,
    activa: true,
  },
  token: tokenDuenio,
}

const duenoNuevo: MeResponse = { ...usuarioDePrueba, rol: 'DUENO', barberiaId: 9 }

function renderizar(auth = authFalso({ usuario: usuarioDePrueba, autenticado: true }, duenoNuevo)) {
  return renderConRutas(<CrearBarberiaPage />, { ruta: '/panel/crear-barberia', auth })
}

const campo = {
  nombre: () => screen.getByLabelText('Nombre de la barbería'),
  slug: () => screen.getByLabelText('Tu link'),
  telefono: () => screen.getByLabelText('Teléfono de la barbería'),
  zona: () => screen.getByLabelText('Zona horaria'),
}
const crear = () => userEvent.click(screen.getByRole('button', { name: 'Crear mi barbería' }))

describe('CrearBarberiaPage: formulario', () => {
  it('ofrece 14 días gratis', () => {
    simularFetch(() => json(404))
    renderizar()
    expect(screen.getByText('14 días gratis')).toBeInTheDocument()
  })

  it('arma el link con el nombre hasta que se edita a mano', async () => {
    simularFetch(() => json(404))
    renderizar()
    await userEvent.type(campo.nombre(), 'Peluquería Ñandú')
    expect(campo.slug()).toHaveValue('peluqueria-nandu')

    await userEvent.clear(campo.slug())
    await userEvent.type(campo.slug(), 'nandu')
    await userEvent.type(campo.nombre(), ' Centro')
    expect(campo.slug()).toHaveValue('nandu')
  })

  it('precarga el teléfono del usuario, la zona por defecto y avisa que cambiar el link rompe el viejo', () => {
    simularFetch(() => json(404))
    renderizar()
    expect(campo.telefono()).toHaveValue('11 5555 5555')
    expect(campo.zona()).toHaveValue('America/Argentina/Buenos_Aires')
    expect(campo.slug()).toHaveAccessibleDescription(/Si después lo cambiás, el link viejo deja de andar/)
  })

  it('pide nombre y link', async () => {
    const fetchMock = simularFetch(() => json(404))
    renderizar()
    await crear()
    expect(await screen.findByText('Ingresá el nombre de la barbería')).toBeInTheDocument()
    expect(screen.getByText('Elegí el link de tu barbería')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    ['con mayúsculas o espacios', 'Barberia Lucas', 'El link solo puede tener minúsculas, números y guiones'],
    ['muy corto', 'ab', 'El link tiene que tener entre 3 y 50 caracteres'],
    ['reservado', 'panel', 'Ese link no está disponible'],
  ])('rechaza un link %s', async (_, slug, mensaje) => {
    const fetchMock = simularFetch(() => json(404))
    renderizar()
    await userEvent.type(campo.nombre(), 'Barbería Lucas')
    await userEvent.clear(campo.slug())
    await userEvent.type(campo.slug(), slug)
    await crear()
    expect(await screen.findByText(mensaje)).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rechaza un teléfono inválido', async () => {
    simularFetch(() => json(404))
    renderizar()
    await userEvent.type(campo.nombre(), 'Barbería Lucas')
    await userEvent.clear(campo.telefono())
    await userEvent.type(campo.telefono(), '12ab')
    await crear()
    expect(await screen.findByText('El teléfono no es válido')).toBeInTheDocument()
  })
})

describe('CrearBarberiaPage: alta', () => {
  it('crea la barbería y entra con el token de la respuesta, sin refresh', async () => {
    const fetchMock = simularFetch((url) =>
      url.endsWith('/api/v1/barberias') ? json(201, respuesta) : json(404),
    )
    const auth = authFalso({ usuario: usuarioDePrueba, autenticado: true }, duenoNuevo)
    const { router } = renderizar(auth)

    await userEvent.type(campo.nombre(), 'Barbería Lucas')
    await userEvent.selectOptions(campo.zona(), 'America/Argentina/Cordoba')
    await crear()

    expect(await rutaActual()).toBe('/panel/barberia-creada')
    expect(router.state.location.state).toEqual({ slug: 'barberia-lucas' })
    expect(auth.login).toHaveBeenCalledExactlyOnceWith(tokenDuenio)

    const urls = urlsPedidas(fetchMock)
    expect(urls).toHaveLength(1)
    expect(urls.some((url) => url.includes('/auth/refresh'))).toBe(false)
    const [, init] = fetchMock.mock.calls[0]
    expect(init?.method).toBe('POST')
    expect(JSON.parse(String(init?.body))).toEqual({
      nombre: 'Barbería Lucas',
      slug: 'barberia-lucas',
      telefono: '11 5555 5555',
      zonaHoraria: 'America/Argentina/Cordoba',
    })
  })

  it('409: el link está en uso, se marca en el campo', async () => {
    simularFetch(() => problema(409, { title: 'Link no disponible', detail: 'Ese link ya está en uso' }))
    const auth = authFalso({ usuario: usuarioDePrueba, autenticado: true }, duenoNuevo)
    renderizar(auth)
    await userEvent.type(campo.nombre(), 'Barbería Lucas')
    await crear()

    expect(await screen.findByText('Ese link ya está en uso')).toBeInTheDocument()
    expect(campo.slug()).toHaveAttribute('aria-invalid', 'true')
    expect(campo.slug()).toHaveFocus()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(auth.login).not.toHaveBeenCalled()
  })

  it('si ya tiene barbería, va al panel', async () => {
    simularFetch(() => json(404))
    renderizar(authFalso({ usuario: duenoNuevo, autenticado: true, rol: 'DUENO', barberiaId: 9 }))
    expect(await rutaActual()).toBe('/panel')
  })
})
