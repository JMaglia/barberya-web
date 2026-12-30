import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { authApi } from '../../api/auth'
import { esApiError } from '../../api/errors'
import { Cargando } from '../../auth/RequireAuth'
import { useAuth } from '../../auth/useAuth'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { PantallaAcceso } from '../../components/compartidos/PantallaAcceso'
import { Button, TextField } from '../../components/ui'
import type { RegistroRequest } from '../../api/types'
import { aplicarErrorApi } from '../../lib/errores'
import { linkTexto } from '../../lib/estilos'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { emailCampo } from '../../lib/validaciones'
import { AvisoLegal } from '../legales/AvisoLegal'
import { barberoApi } from './api'
import { PASSWORD_MAX, PASSWORD_MIN, passwordNueva } from './esquemas'
import { conVolver, rutaSegunRol } from './rutaSegunRol'

const esquema = z.object({
  nombre: z.string().trim().min(1, 'Ingresá tu nombre').max(80, 'El nombre puede tener hasta 80 caracteres'),
  email: emailCampo,
  telefono: z
    .string()
    .trim()
    .min(1, 'Ingresá tu celular')
    .max(30, 'El celular puede tener hasta 30 caracteres'),
  password: passwordNueva,
})

type DatosRegistro = z.infer<typeof esquema>

const CAMPOS = ['nombre', 'email', 'telefono', 'password'] as const

/** Falló el login automático: la cuenta ya quedó creada, solo falta entrar. */
class ErrorDeLogin {
  readonly causa: unknown
  constructor(causa: unknown) {
    this.causa = causa
  }
}

/** Crear cuenta. El registro no deja la sesión abierta, así que después se hace el login con los mismos datos. */
export function RegistroPage() {
  const { usuario, cargando, login } = useAuth()
  const [params] = useSearchParams()
  const volver = params.get('volver')
  const navigate = useNavigate()
  const espera = useEsperaReintento()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DatosRegistro>({
    resolver: zodResolver(esquema),
    defaultValues: { nombre: '', email: '', telefono: '', password: '' },
  })

  const crearCuenta = useMutation({
    mutationFn: async (datos: RegistroRequest) => {
      await barberoApi.registro(datos)
      try {
        const token = await authApi.login({
          email: datos.email,
          password: datos.password,
          mantenerSesion: true,
        })
        return await login(token)
      } catch (e) {
        throw new ErrorDeLogin(e)
      }
    },
  })

  async function enviar(datos: DatosRegistro) {
    try {
      const me = await crearCuenta.mutateAsync(datos)
      navigate(rutaSegunRol(me, volver), { replace: true })
    } catch (e) {
      if (e instanceof ErrorDeLogin) {
        setError('root', {
          message: 'Tu cuenta quedó creada, pero no pudimos hacerte entrar. Probá ingresando.',
        })
        return
      }
      if (esApiError(e) && e.status === 409) {
        setError('email', { message: e.detail }, { shouldFocus: true })
        return
      }
      espera.iniciar(aplicarErrorApi(e, setError, CAMPOS))
    }
  }

  if (cargando) return <Cargando />
  if (usuario && crearCuenta.isIdle) return <Navigate to={rutaSegunRol(usuario, volver)} replace />

  return (
    <PantallaAcceso
      enCompu="tarjeta"
      titulo="Creá tu cuenta"
      bajada="Con tu cuenta reservás turnos o administrás tu barbería."
    >
      <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
        <TextField
          label="Nombre"
          autoComplete="name"
          placeholder="Cómo te llamás"
          error={errors.nombre?.message}
          {...register('nombre')}
        />
        <TextField
          label="Mail"
          type="email"
          autoComplete="email"
          placeholder="tu@email.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Celular"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="11 5555 5555"
          error={errors.telefono?.message}
          {...register('telefono')}
        />
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          hint={`Entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres.`}
          error={errors.password?.message}
          {...register('password')}
        />
        <AvisoError>
          {errors.root?.message}
          {errors.root && crearCuenta.error instanceof ErrorDeLogin && (
            <>
              {' '}
              <Link to={conVolver('/entrar', volver)} className={linkTexto}>
                Ir a ingresar
              </Link>
            </>
          )}
        </AvisoError>
        <Button type="submit" fullWidth loading={isSubmitting} disabled={espera.esperando}>
          {espera.esperando ? `Probá de nuevo en ${espera.texto}` : 'Crear cuenta'}
        </Button>
      </form>
      <AvisoLegal />

      <p className="text-center text-[15px]">
        <span className="text-apagado">¿Ya tenés cuenta?</span>{' '}
        <Link to={conVolver('/entrar', volver)} className={linkTexto}>
          Ingresá
        </Link>
      </p>
    </PantallaAcceso>
  )
}
