import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router'
import { z } from 'zod'
import { authApi } from '../api/auth'
import { esApiError } from '../api/errors'
import { setToken } from '../api/tokenStore'
import { rutaDeVueltaSegura } from './rutaDeVuelta'
import { useAuth } from './useAuth'

const esquema = z.object({
  email: z.email('Ingresá un mail válido'),
  password: z.string().min(1, 'Ingresá tu contraseña'),
  mantenerSesion: z.boolean(),
})

type DatosEntrar = z.infer<typeof esquema>

/** Pantalla de prueba: login por mail y contraseña, y los datos de /me. La pantalla real viene en otro PR. */
export function EntrarPage() {
  const { usuario, cargando, login, logout, refrescarUsuario } = useAuth()
  const [params] = useSearchParams()
  const volver = rutaDeVueltaSegura(params.get('volver'))
  const [resultadoPrueba, setResultadoPrueba] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DatosEntrar>({
    resolver: zodResolver(esquema),
    defaultValues: { email: '', password: '', mantenerSesion: true },
  })

  async function entrar(datos: DatosEntrar) {
    try {
      await login(await authApi.login(datos))
    } catch (error) {
      if (!esApiError(error)) throw error
      for (const [campo, mensaje] of Object.entries(error.errores)) {
        if (campo in datos) setError(campo as keyof DatosEntrar, { message: mensaje })
      }
      setError('root', { message: error.detail })
    }
  }

  async function probarRefresh() {
    setResultadoPrueba(null)
    setToken('token-invalido-de-prueba')
    try {
      await refrescarUsuario()
      setResultadoPrueba('OK: /me dio 401, se refrescó el token y se reintentó.')
    } catch (error) {
      setResultadoPrueba(`Falló: ${esApiError(error) ? error.detail : String(error)}`)
    }
  }

  if (cargando) return <p className="p-6 text-texto-secundario">Cargando…</p>

  if (usuario) {
    return (
      <section className="mx-auto max-w-lg space-y-4 p-6">
        <h1 className="text-2xl font-semibold text-acento">Entraste</h1>
        <pre className="overflow-auto rounded bg-superficie p-4 text-sm">
          {JSON.stringify(usuario, null, 2)}
        </pre>
        <div className="flex flex-wrap gap-3">
          {import.meta.env.DEV && (
            <button type="button" className="rounded border border-acento px-3 py-1" onClick={probarRefresh}>
              Probar refresh
            </button>
          )}
          <button type="button" className="rounded border border-texto-secundario px-3 py-1" onClick={logout}>
            Salir
          </button>
          {volver && (
            <Link to={volver} className="rounded bg-acento px-3 py-1 text-fondo">
              Seguir a {volver}
            </Link>
          )}
        </div>
        {resultadoPrueba && <p className="text-sm text-texto-secundario">{resultadoPrueba}</p>}
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-sm space-y-4 p-6">
      <h1 className="text-2xl font-semibold text-acento">Entrar</h1>
      <form onSubmit={handleSubmit(entrar)} noValidate className="space-y-3">
        <label className="block">
          <span className="text-sm text-texto-secundario">Mail</span>
          <input
            type="email"
            autoComplete="email"
            className="mt-1 w-full rounded bg-superficie px-3 py-2"
            aria-invalid={!!errors.email}
            {...register('email')}
          />
          {errors.email && <span className="text-sm text-error">{errors.email.message}</span>}
        </label>
        <label className="block">
          <span className="text-sm text-texto-secundario">Contraseña</span>
          <input
            type="password"
            autoComplete="current-password"
            className="mt-1 w-full rounded bg-superficie px-3 py-2"
            aria-invalid={!!errors.password}
            {...register('password')}
          />
          {errors.password && <span className="text-sm text-error">{errors.password.message}</span>}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...register('mantenerSesion')} />
          Mantener la sesión iniciada
        </label>
        {errors.root && (
          <p role="alert" className="text-sm text-error">
            {errors.root.message}
          </p>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded bg-acento py-2 font-semibold text-fondo disabled:opacity-60"
        >
          {isSubmitting ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </section>
  )
}
