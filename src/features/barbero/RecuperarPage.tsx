import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { MailCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { PantallaAcceso } from '../../components/compartidos/PantallaAcceso'
import { buttonClassName, Button, Card, ICON_PROPS, TextField } from '../../components/ui'
import { aplicarErrorApi } from '../../lib/errores'
import { linkTexto } from '../../lib/estilos'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { emailCampo } from '../../lib/validaciones'
import { barberoApi } from './api'
import { RUTA_ENTRAR_CON_MAIL } from './rutaSegunRol'

export const MENSAJE_RECUPERAR_ENVIADO =
  'Si el mail está registrado, te mandamos un link para restablecer la contraseña. Revisá también el correo no deseado.'

const esquema = z.object({ email: emailCampo })

type DatosRecuperar = z.infer<typeof esquema>

/** Olvidé mi contraseña. El backend responde 200 exista o no el mail, así que el mensaje es siempre el mismo. */
export function RecuperarPage() {
  const espera = useEsperaReintento()
  const recuperar = useMutation({ mutationFn: barberoApi.recuperar })

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DatosRecuperar>({ resolver: zodResolver(esquema), defaultValues: { email: '' } })

  async function enviar(datos: DatosRecuperar) {
    try {
      await recuperar.mutateAsync(datos)
    } catch (e) {
      espera.iniciar(aplicarErrorApi(e, setError, ['email']))
    }
  }

  if (recuperar.isSuccess) {
    return (
      <PantallaAcceso enCompu="tarjeta" titulo="Revisá tu mail">
        <Card className="flex items-start gap-3">
          <MailCheck {...ICON_PROPS} aria-hidden className="mt-0.5 shrink-0" />
          <p role="status" className="text-[15px] text-texto-suave">
            {MENSAJE_RECUPERAR_ENVIADO}
          </p>
        </Card>
        <Link to={RUTA_ENTRAR_CON_MAIL} className={buttonClassName('secondary', true)}>
          Volver a ingresar
        </Link>
      </PantallaAcceso>
    )
  }

  return (
    <PantallaAcceso
      enCompu="tarjeta"
      titulo="¿Olvidaste tu contraseña?"
      bajada="Escribí el mail de tu cuenta y te mandamos un link para crear una nueva."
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
        <AvisoError>{errors.root?.message}</AvisoError>
        <Button type="submit" fullWidth loading={isSubmitting} disabled={espera.esperando}>
          {espera.esperando ? `Probá de nuevo en ${espera.texto}` : 'Mandame el link'}
        </Button>
      </form>
      <p className="text-center text-[15px]">
        <Link to={RUTA_ENTRAR_CON_MAIL} className={linkTexto}>
          Volver a ingresar
        </Link>
      </p>
    </PantallaAcceso>
  )
}
