import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BarberiaPublicaResponse, FranjaHoraria, ServicioPublicoResponse } from '../../api/types'
import {
  authFalso,
  json,
  problema,
  renderConRutas,
  simularFetch,
  usuarioDePrueba,
} from '../../test/renderConRutas'
import { BarberiaPage } from './BarberiaPage'
import { EncabezadoCliente } from './EncabezadoCliente'

// Jueves 10 de diciembre, 9:00 en Buenos Aires.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-10T12:00:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const barberia: BarberiaPublicaResponse = {
  nombre: 'Barbería Lucas',
  slug: 'barberia-lucas',
  direccion: 'Av. Corrientes 1234, CABA',
  telefono: '11 5555 5555',
  zonaHoraria: 'America/Argentina/Buenos_Aires',
  cancelarHastaHoras: 24,
  reservaMaxDias: 30,
  reservaMinMinutos: 60,
}
const servicios: ServicioPublicoResponse[] = [
  { id: 4, nombre: 'Corte y barba', descripcion: null, duracionMin: 45, precio: 12000 },
  { id: 3, nombre: 'Corte', descripcion: null, duracionMin: 30, precio: 8000 },
]
const horarios: FranjaHoraria[] = [{ diaSemana: 4, horaInicio: '08:00', horaFin: '20:00' }]

function backend(datos: Partial<BarberiaPublicaResponse> = {}, franjas = horarios, lista = servicios) {
  simularFetch((url) => {
    if (url.endsWith('/barberia-lucas')) return json(200, { ...barberia, ...datos })
    if (url.endsWith('/servicios')) return json(200, lista)
    if (url.endsWith('/horarios')) return json(200, franjas)
    return problema(500)
  })
}

const renderizar = (ruta = '/barberia-lucas', auth = authFalso()) =>
  renderConRutas(
    <>
      <EncabezadoCliente />
      <BarberiaPage />
    </>,
    { ruta, path: '/:slug', auth },
  )

describe('BarberiaPage', () => {
  it('muestra nombre, dirección con "Cómo llegar", apertura, precio desde y "Sacar turno"', async () => {
    backend()
    renderizar()

    expect(await screen.findByRole('heading', { level: 1, name: 'Barbería Lucas' })).toBeInTheDocument()
    expect(screen.getByText(/Av\. Corrientes 1234/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cómo llegar' })).toHaveAttribute(
      'href',
      expect.stringContaining('google.com/maps/search/?api=1&query=Av.%20Corrientes'),
    )
    expect(await screen.findByText('Abierto · cierra 20 h')).toBeInTheDocument()
    expect(await screen.findByText(/^Desde \$\s*8\.000$/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sacar turno' })).toHaveAttribute(
      'href',
      '/barberia-lucas/reservar',
    )
    expect(screen.getByText('Reservás con tu cuenta de BarberYA')).toBeInTheDocument()
  })

  it('sin dirección no muestra "Cómo llegar"; sin horarios no muestra el chip de apertura', async () => {
    backend({ direccion: null }, [])
    renderizar()

    await screen.findByText(/^Desde /)
    expect(screen.queryByRole('link', { name: 'Cómo llegar' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Abierto|Cerrado/)).not.toBeInTheDocument()
  })

  it('con sesión, el encabezado lleva a mis turnos y el avatar a mi cuenta', async () => {
    backend()
    renderizar(
      '/barberia-lucas',
      authFalso({ usuario: usuarioDePrueba, autenticado: true, perfilCompleto: true }),
    )

    expect(await screen.findByRole('link', { name: 'Mis turnos' })).toHaveAttribute('href', '/mis-turnos')
    expect(screen.getByRole('link', { name: 'Mi cuenta' })).toHaveAttribute('href', '/mi-cuenta')
  })

  it('sin sesión no hay avatar', async () => {
    backend()
    renderizar()
    await screen.findByRole('heading', { level: 1, name: 'Barbería Lucas' })
    expect(screen.queryByRole('link', { name: 'Mis turnos' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Mi cuenta' })).not.toBeInTheDocument()
  })

  it('cada servicio es un link a reservar con ese servicio ya elegido', async () => {
    backend({}, horarios, [servicios[0], { ...servicios[1], descripcion: 'Con máquina y tijera' }])
    renderizar()

    const tarjeta = await screen.findByRole('region', { name: 'Servicios' })
    const [corteYBarba, corte] = within(tarjeta).getAllByRole('link')
    expect(corteYBarba).toHaveAttribute('href', '/barberia-lucas/reservar?servicio=4')
    expect(corteYBarba).toHaveTextContent(/^Corte y barba45 min\$\s*12\.000$/)
    expect(corte).toHaveAttribute('href', '/barberia-lucas/reservar?servicio=3')
    expect(corte).toHaveTextContent(/^CorteCon máquina y tijera · 30 min\$\s*8\.000$/)
  })

  it('sin servicios no muestra la tarjeta', async () => {
    backend({}, horarios, [])
    renderizar()
    await screen.findByText('Abierto · cierra 20 h')
    expect(screen.queryByRole('region', { name: 'Servicios' })).not.toBeInTheDocument()
    expect(screen.queryByText(/^Desde/)).not.toBeInTheDocument()
  })

  it('404: "No encontramos esa barbería"', async () => {
    simularFetch(() => problema(404, { detail: 'No encontramos esa barbería' }))
    renderizar('/no-existe')
    expect(await screen.findByRole('heading', { name: 'No encontramos esa barbería' })).toBeInTheDocument()
  })
})
