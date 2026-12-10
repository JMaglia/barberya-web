import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { MeResponse } from '../../../api/types'
import {
  authFalso,
  json,
  problema,
  renderConRutas,
  rutaActual,
  simularFetch,
  usuarioDePrueba,
} from '../../../test/renderConRutas'
import { CompletarPerfilPage } from './CompletarPerfilPage'

afterEach(() => {
  vi.unstubAllGlobals()
})

const sinPerfil: MeResponse = { ...usuarioDePrueba, nombre: null, telefono: null, perfilCompleto: false }
const conSesion = (usuario: MeResponse = sinPerfil) =>
  authFalso({ usuario, autenticado: true, perfilCompleto: usuario.perfilCompleto })

function backendOk() {
  return simularFetch((url, metodo, body) =>
    url.endsWith('/api/v1/me') && metodo === 'PATCH'
      ? json(200, { ...sinPerfil, ...(body as object), perfilCompleto: true })
      : json(404),
  )
}

describe('CompletarPerfilPage', () => {
  it('valida nombre y celular sin llamar al backend', async () => {
    const fetchMock = backendOk()
    renderConRutas(<CompletarPerfilPage />, { ruta: '/completar-perfil', auth: conSesion() })
    await userEvent.click(screen.getByRole('button', { name: 'Guardar y seguir' }))
    expect(await screen.findByText('Ingresá tu nombre')).toBeInTheDocument()
    expect(screen.getByText('Ingresá tu celular')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Nombre'), 'Lucas')
    await userEvent.type(screen.getByLabelText('Celular'), '123')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar y seguir' }))
    expect(await screen.findByText('El celular no es válido')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('guarda con PATCH /me y sigue a volver', async () => {
    const fetchMock = backendOk()
    renderConRutas(<CompletarPerfilPage />, {
      ruta: '/completar-perfil?volver=%2Fbarberia-lucas%2Freservar',
      auth: conSesion(),
    })
    await userEvent.type(screen.getByLabelText('Nombre'), '  Lucas ')
    await userEvent.type(screen.getByLabelText('Celular'), '+54 9 11 5555-5555')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar y seguir' }))

    expect(await rutaActual()).toBe('/barberia-lucas/reservar')
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toMatch(/\/api\/v1\/me$/)
    expect(init?.method).toBe('PATCH')
    expect(JSON.parse(String(init?.body))).toEqual({ nombre: 'Lucas', telefono: '+54 9 11 5555-5555' })
  })

  it('marca los campos con los errores del backend', async () => {
    simularFetch(() =>
      problema(400, {
        detail: 'Revisá los datos ingresados',
        errores: { telefono: 'El celular no es válido' },
      }),
    )
    renderConRutas(<CompletarPerfilPage />, { ruta: '/completar-perfil', auth: conSesion() })
    await userEvent.type(screen.getByLabelText('Nombre'), 'Lucas')
    await userEvent.type(screen.getByLabelText('Celular'), '11 5555 5555')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar y seguir' }))
    expect(await screen.findByText('El celular no es válido')).toBeInTheDocument()
    expect(screen.getByLabelText('Celular')).toHaveAttribute('aria-invalid', 'true')
  })

  it('carga lo que ya tenga el usuario', () => {
    backendOk()
    renderConRutas(<CompletarPerfilPage />, {
      ruta: '/completar-perfil',
      auth: conSesion({ ...sinPerfil, nombre: 'Lucas' }),
    })
    expect(screen.getByLabelText('Nombre')).toHaveValue('Lucas')
  })

  it('sin sesión manda a ingresar con el mismo volver', async () => {
    backendOk()
    renderConRutas(<CompletarPerfilPage />, { ruta: '/completar-perfil?volver=/mis-turnos' })
    expect(await rutaActual()).toBe('/ingresar?volver=%2Fmis-turnos')
  })

  it('con el perfil ya completo sigue directo (y no a un volver externo)', async () => {
    backendOk()
    renderConRutas(<CompletarPerfilPage />, {
      ruta: '/completar-perfil?volver=https://evil.com',
      auth: conSesion(usuarioDePrueba),
    })
    expect(await rutaActual()).toBe('/')
  })
})
