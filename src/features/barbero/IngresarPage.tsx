import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { authApi } from '../../api/auth'
import { esApiError } from '../../api/errors'
import type { LoginRequest } from '../../api/types'
import { Cargando } from '../../auth/RequireAuth'
import { rutaDeVueltaSegura } from '../../auth/rutaDeVuelta'
import { useAuth } from '../../auth/useAuth'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { PantallaAcceso } from '../../components/compartidos/PantallaAcceso'
import { Button, Checkbox, TextField } from '../../components/ui'
import { aplicarErrorApi } from '../../lib/errores'
import { linkTexto } from '../../lib/estilos'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { emailCampo } from '../../lib/validaciones'
import { ElegirAcceso } from './ElegirAcceso'
import { conVolver, RUTA_CREAR_BARBERIA, rutaSegunRol } from './rutaSegunRol'

export const MENSAJE_CREDENCIALES_INVALIDAS = 'Mail o contraseña incorrectos'

const esquema = z.object({
  email: emailCampo,
  password: z.string().min(1, 'Ingresá tu contraseña'),
  mantenerSesion: z.boolean(),
})

type DatosIngresar = z.infer<typeof esquema>

/**
 * /entrar. Si no se sabe a dónde va (sin ?volver ni ?con=mail), pregunta si es cliente o barbero. Ya logueado, manda
 * a cada uno a su pantalla según /me (ver rutaSegunRol).
 */
export function IngresarPage() {
  const { usuario, cargando } = useAuth()
  const [params] = useSearchParams()
  const sinDestino = rutaDeVueltaSegura(params.get('volver')) === null && params.get('con') !== 'mail'
  if (!cargando && !usuario && sinDestino) return <ElegirAcceso />
  return <IngresarConMail />
}

/** Mail y contraseña: el barbero, y los clientes que crearon su cuenta con contraseña. */
function IngresarConMail() {
  const { usuario, cargando, login } = useAuth()
  const [params] = useSearchParams()
  const volver = params.get('volver')
  const esBarbero = /^\/panel(\/|\?|$)/.test(rutaDeVueltaSegura(volver) ?? '')
  const navigate = useNavigate()
  const espera = useEsperaReintento()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DatosIngresar>({
    resolver: zodResolver(esquema),
    defaultValues: { email: '', password: '', mantenerSesion: true },
  })

  const ingresar = useMutation({
    mutationFn: async (datos: LoginRequest) => login(await authApi.login(datos)),
  })

  async function enviar(datos: DatosIngresar) {
    try {
      const me = await ingresar.mutateAsync(datos)
      navigate(rutaSegunRol(me, volver), { replace: true })
    } catch (e) {
      if (esApiError(e) && e.status === 401) {
        setError('root', { message: MENSAJE_CREDENCIALES_INVALIDAS })
        return
      }
      espera.iniciar(aplicarErrorApi(e, setError, ['email', 'password']))
    }
  }

  if (cargando) return <Cargando />
  // Ya tenía sesión (y no es la que se está abriendo con este formulario): directo a su pantalla.
  if (usuario && ingresar.isIdle) return <Navigate to={rutaSegunRol(usuario, volver)} replace />

  return (
    <PantallaAcceso
      enCompu="tarjeta"
      titulo={esBarbero ? 'Ingresá a tu barbería' : 'Ingresá a BarberYA'}
      bajada={
        esBarbero
          ? 'Con el mail y la contraseña de tu cuenta.'
          : 'Entrá con tu cuenta para ver tus turnos y tu inicio.'
      }
    >
      <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
        <TextField
          label="Mail"
          type="email"
          autoComplete="email"
          placeholder="tu@email.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          placeholder="Tu contraseña"
          error={errors.password?.message}
          {...register('password')}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <Checkbox label="Mantener sesión iniciada" {...register('mantenerSesion')} />
          <Link to="/recuperar" className={`${linkTexto} text-[15px]`}>
            ¿La olvidaste?
          </Link>
        </div>
        <AvisoError>{errors.root?.message}</AvisoError>
        <Button type="submit" fullWidth loading={isSubmitting} disabled={espera.esperando}>
          {espera.esperando ? `Probá de nuevo en ${espera.texto}` : 'Ingresar'}
        </Button>
      </form>

      <div className="flex flex-col items-center gap-2 text-center text-[15px]">
        <p>
          <span className="text-apagado">¿Primera vez?</span>{' '}
          <Link to={conVolver('/registro', volver)} className={linkTexto}>
            Crear cuenta
          </Link>
        </p>
        {esBarbero ? (
          <p>
            <span className="text-apagado">¿Sos cliente?</span>{' '}
            <Link to={conVolver('/ingresar', '/mis-turnos')} className={linkTexto}>
              Entrá por acá
            </Link>
          </p>
        ) : (
          <p>
            <span className="text-apagado">¿Tenés una barbería?</span>{' '}
            <Link to={conVolver('/registro', RUTA_CREAR_BARBERIA)} className={linkTexto}>
              Creá tu cuenta de barbero
            </Link>
          </p>
        )}
      </div>
    </PantallaAcceso>
  )
}
