import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router'
import { z } from 'zod'
import { authApi } from '../api/auth'
import { esApiError } from '../api/errors'
import { setToken } from '../api/tokenStore'
import { Button, buttonClassName, Card, Caption, Spinner, TextField } from '../components/ui'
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

  if (cargando) {
    return (
      <div className="flex justify-center p-10 text-apagado">
        <Spinner size={28} />
      </div>
    )
  }

  if (usuario) {
    return (
      <section className="mx-auto max-w-[480px] space-y-5 px-5 py-8">
        <h1 className="text-titulo">Entraste</h1>
        <Card padding="none">
          <pre className="overflow-auto p-4 text-[13px] text-texto-suave">
            {JSON.stringify(usuario, null, 2)}
          </pre>
        </Card>
        <div className="flex flex-col gap-3">
          {volver && (
            <Link to={volver} className={buttonClassName('primary', true)}>
              Seguir a {volver}
            </Link>
          )}
          {import.meta.env.DEV && (
            <Button variant="secondary" fullWidth onClick={probarRefresh}>
              Probar refresh
            </Button>
          )}
          <Button variant="ghost" fullWidth onClick={logout}>
            Salir
          </Button>
        </div>
        {resultadoPrueba && <Caption>{resultadoPrueba}</Caption>}
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-[480px] space-y-6 px-5 py-8">
      <h1 className="text-titulo">Entrar</h1>
      <form onSubmit={handleSubmit(entrar)} noValidate className="space-y-4">
        <TextField
          label="Mail"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <label className="flex items-center gap-3 text-[15px] text-texto-suave">
          <input type="checkbox" className="size-5 accent-oro" {...register('mantenerSesion')} />
          Mantener la sesión iniciada
        </label>
        {errors.root && (
          <p role="alert" className="text-[15px] font-medium text-aviso">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" fullWidth loading={isSubmitting}>
          Entrar
        </Button>
      </form>
    </section>
  )
}
