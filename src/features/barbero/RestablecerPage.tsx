import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { esApiError } from '../../api/errors'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { PantallaAcceso } from '../../components/compartidos/PantallaAcceso'
import { buttonClassName, Button, TextField, useToast } from '../../components/ui'
import { aplicarErrorApi } from '../../lib/errores'
import { linkTexto } from '../../lib/estilos'
import { barberoApi } from './api'
import { PASSWORD_MAX, PASSWORD_MIN, passwordNueva } from './esquemas'
import { RUTA_ENTRAR_CON_MAIL } from './rutaSegunRol'

export const MENSAJE_LINK_INVALIDO = 'El link para restablecer la contraseña no es válido o venció.'

const esquema = z
  .object({
    nuevaPassword: passwordNueva,
    repetir: z.string().min(1, 'Repetí la contraseña'),
  })
  .refine((datos) => datos.nuevaPassword === datos.repetir, {
    path: ['repetir'],
    message: 'Las contraseñas no coinciden',
  })

type DatosRestablecer = z.infer<typeof esquema>

/** Crear una contraseña nueva desde el link del mail: /restablecer?token=... (lo arma AuthService.recuperar). */
export function RestablecerPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const navigate = useNavigate()
  const { toast } = useToast()
  const restablecer = useMutation({ mutationFn: barberoApi.restablecer })

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DatosRestablecer>({
    resolver: zodResolver(esquema),
    defaultValues: { nuevaPassword: '', repetir: '' },
  })

  if (!token) {
    return (
      <PantallaAcceso
        enCompu="tarjeta"
        titulo="Link incompleto"
        bajada="Abrí el link tal cual te llegó al mail, o pedí uno nuevo."
      >
        <Link to="/recuperar" className={buttonClassName('primary', true)}>
          Pedí un link nuevo
        </Link>
      </PantallaAcceso>
    )
  }

  // Arrow después del chequeo de arriba: así TypeScript sabe que el token no es null.
  const enviar = async (datos: DatosRestablecer) => {
    try {
      await restablecer.mutateAsync({ token, nuevaPassword: datos.nuevaPassword })
      toast({ tipo: 'exito', mensaje: 'Listo, ya podés entrar con tu nueva contraseña' })
      navigate(RUTA_ENTRAR_CON_MAIL, { replace: true })
    } catch (e) {
      // 400 sin errores por campo = el token no sirve (venció o ya se usó). Con errores, es la contraseña.
      if (esApiError(e) && e.status === 400 && !e.errores.nuevaPassword) {
        setError('root', { type: 'linkInvalido', message: MENSAJE_LINK_INVALIDO })
        return
      }
      aplicarErrorApi(e, setError, ['nuevaPassword'])
    }
  }

  return (
    <PantallaAcceso
      enCompu="tarjeta"
      titulo="Creá tu nueva contraseña"
      bajada="Después vas a poder entrar con ella."
    >
      <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
        <TextField
          label="Nueva contraseña"
          type="password"
          autoComplete="new-password"
          hint={`Entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres.`}
          error={errors.nuevaPassword?.message}
          {...register('nuevaPassword')}
        />
        <TextField
          label="Repetila"
          type="password"
          autoComplete="new-password"
          error={errors.repetir?.message}
          {...register('repetir')}
        />
        <AvisoError>
          {errors.root?.message}
          {errors.root?.type === 'linkInvalido' && (
            <>
              {' '}
              <Link to="/recuperar" className={linkTexto}>
                Pedí un link nuevo
              </Link>
            </>
          )}
        </AvisoError>
        <Button type="submit" fullWidth loading={isSubmitting}>
          Guardar contraseña
        </Button>
      </form>
    </PantallaAcceso>
  )
}
