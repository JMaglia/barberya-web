import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  authFalso,
  json,
  problema,
  renderConRutas,
  rutaActual,
  simularFetch,
  tokenDePrueba,
  urlsPedidas,
} from '../../test/renderConRutas'
import { RegistroPage } from './RegistroPage'

afterEach(() => vi.unstubAllGlobals())

async function completar(datos: Partial<Record<'nombre' | 'mail' | 'celular' | 'password', string>> = {}) {
  const {
    nombre = 'Lucas',
    mail = 'lucas@example.com',
    celular = '11 5555 5555',
    password = 'secreta123',
  } = datos
  if (nombre) await userEvent.type(screen.getByLabelText('Nombre'), nombre)
  if (mail) await userEvent.type(screen.getByLabelText('Mail'), mail)
  if (celular) await userEvent.type(screen.getByLabelText('Celular'), celular)
  if (password) await userEvent.type(screen.getByLabelText('Contraseña'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
}

describe('RegistroPage: validaciones', () => {
  it('pide todos los campos', async () => {
    const fetchMock = simularFetch(() => json(404))
    renderConRutas(<RegistroPage />, { ruta: '/registro' })
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    expect(await screen.findByText('Ingresá tu nombre')).toBeInTheDocument()
    expect(screen.getByText('Ingresá tu mail')).toBeInTheDocument()
    expect(screen.getByText('Ingresá tu celular')).toBeInTheDocument()
    expect(screen.getByText('Ingresá una contraseña')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rechaza un mail inválido', async () => {
    simularFetch(() => json(404))
    renderConRutas(<RegistroPage />, { ruta: '/registro' })
    await completar({ mail: 'lucas.example.com' })
    expect(await screen.findByText('El mail no es válido')).toBeInTheDocument()
  })

  it.each([
    ['corta', 'corta12'],
    ['larga', 'a'.repeat(73)],
  ])('rechaza una contraseña muy %s', async (_, password) => {
    const fetchMock = simularFetch(() => json(404))
    renderConRutas(<RegistroPage />, { ruta: '/registro' })
    await completar({ password })
    expect(
      await screen.findByText('La contraseña tiene que tener entre 8 y 72 caracteres'),
    ).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('RegistroPage: alta', () => {
  it('crea la cuenta, hace el login solo y respeta el volver', async () => {
    const fetchMock = simularFetch((url) => {
      if (url.endsWith('/api/v1/auth/registro'))
        return json(201, { id: 1, nombre: 'Lucas', email: 'lucas@example.com', telefono: '11 5555 5555' })
      if (url.endsWith('/api/v1/auth/login')) return json(200, tokenDePrueba)
      return json(404)
    })
    const auth = authFalso()
    renderConRutas(<RegistroPage />, {
      ruta: '/registro?volver=%2Fpanel%2Fcrear-barberia',
      path: '/registro',
      auth,
    })
    await completar()

    expect(await rutaActual()).toBe('/panel/crear-barberia')
    expect(urlsPedidas(fetchMock).map((u) => u.replace(/^.*\/api/, '/api'))).toEqual([
      '/api/v1/auth/registro',
      '/api/v1/auth/login',
    ])
    const [, initLogin] = fetchMock.mock.calls[1]
    expect(JSON.parse(String(initLogin?.body))).toEqual({
      email: 'lucas@example.com',
      password: 'secreta123',
      mantenerSesion: true,
    })
    expect(auth.login).toHaveBeenCalledWith(tokenDePrueba)
  })

  it('409: el mail ya tiene cuenta, se marca en el campo', async () => {
    simularFetch(() =>
      problema(409, { title: 'Mail ya registrado', detail: 'Ya existe una cuenta con ese mail' }),
    )
    renderConRutas(<RegistroPage />, { ruta: '/registro' })
    await completar()
    expect(await screen.findByText('Ya existe una cuenta con ese mail')).toBeInTheDocument()
    expect(screen.getByLabelText('Mail')).toHaveAttribute('aria-invalid', 'true')
  })

  it('400 con errores por campo los marca en el formulario', async () => {
    simularFetch(() =>
      problema(400, {
        detail: 'Revisá los datos ingresados',
        errores: { telefono: 'El celular puede tener hasta 30 caracteres' },
      }),
    )
    renderConRutas(<RegistroPage />, { ruta: '/registro' })
    await completar()
    expect(await screen.findByText('El celular puede tener hasta 30 caracteres')).toBeInTheDocument()
    expect(screen.getByLabelText('Celular')).toHaveAttribute('aria-invalid', 'true')
  })

  it('el aviso de error solo aparece cuando hay un error, con su texto', async () => {
    simularFetch(() => problema(500, { detail: 'No pudimos crear tu cuenta' }))
    renderConRutas(<RegistroPage />, { ruta: '/registro' })
    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await completar()
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos crear tu cuenta')
  })

  it('429 en el registro muestra el detalle y deshabilita el botón', async () => {
    simularFetch(() =>
      problema(
        429,
        {
          detail: 'Hiciste demasiados intentos. Probá de nuevo en 60 minuto(s).',
          codigo: 'DEMASIADOS_INTENTOS',
        },
        { 'Retry-After': '3600' },
      ),
    )
    renderConRutas(<RegistroPage />, { ruta: '/registro' })
    await completar()
    expect(await screen.findByRole('alert')).toHaveTextContent('Hiciste demasiados intentos')
    expect(screen.getByRole('button', { name: 'Probá de nuevo en 60:00' })).toBeDisabled()
  })
})
