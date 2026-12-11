import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { authApi } from '../../../api/auth'
import { esApiError } from '../../../api/errors'
import type { TokenResponse } from '../../../api/types'
import { Cargando } from '../../../auth/RequireAuth'
import { destinoTrasIngreso, rutaDeVueltaSegura } from '../../../auth/rutaDeVuelta'
import { useAuth } from '../../../auth/useAuth'
import { AvisoError } from '../../../components/compartidos/AvisoError'
import { AppHeader, Button, TextField } from '../../../components/ui'
import { aplicarErrorApi } from '../../../lib/errores'
import { emailCampo } from '../../../lib/validaciones'
import { clienteApi } from '../api'
import { BotonGoogle } from './BotonGoogle'
import { PasoCodigo } from './PasoCodigo'
import { slugDeVolver } from './slugDeVolver'
import { useCuentaRegresiva } from './useCuentaRegresiva'

const esquemaMail = z.object({ email: emailCampo })
type DatosMail = z.infer<typeof esquemaMail>

const MENSAJE_ERROR_GOOGLE = 'No pudimos entrar con Google. Probá de nuevo o usá tu mail.'

/**
 * /ingresar?volver=<ruta>: login del cliente sin contraseña. Paso 1, Google o el mail; paso 2, el código que llegó
 * por mail. Después vuelve a `volver` (o pasa antes por /completar-perfil si le faltan nombre o celular).
 */
export function IngresarClientePage() {
  const { usuario, cargando, login } = useAuth()
  const [params] = useSearchParams()
  const volver = params.get('volver')
  const navigate = useNavigate()
  const nombreBarberia = useNombreBarberia(volver)
  // Mientras se abre la sesión desde esta pantalla, la navegación la hace `ingresar` (no el <Navigate> de abajo).
  const [ingresando, setIngresando] = useState(false)
  // El mail queda solo en memoria: no va a la URL.
  const [emailEnviado, setEmailEnviado] = useState<string | null>(null)
  const volvioAlMail = useRef(false)
  const espera = useCuentaRegresiva()

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<DatosMail>({ resolver: zodResolver(esquemaMail), defaultValues: { email: '' } })

  const ingresar = useCallback(
    async (token: TokenResponse) => {
      setIngresando(true)
      try {
        const me = await login(token)
        navigate(destinoTrasIngreso(me, volver), { replace: true })
      } catch (e) {
        setIngresando(false)
        throw e
      }
    },
    [login, navigate, volver],
  )

  const google = useMutation({
    mutationFn: async (credential: string) =>
      ingresar(await authApi.google({ idToken: credential, mantenerSesion: true })),
  })
  const errorGoogle = google.error
    ? esApiError(google.error)
      ? google.error.detail
      : MENSAJE_ERROR_GOOGLE
    : null

  async function pedirCodigo({ email }: DatosMail) {
    try {
      await authApi.solicitarCodigo({ email })
      setEmailEnviado(email)
    } catch (e) {
      espera.desdeError(aplicarErrorApi(e, setError, ['email']))
    }
  }

  function cambiarMail() {
    volvioAlMail.current = true
    setEmailEnviado(null)
  }

  // Al volver del paso del código, el foco va al mail.
  useEffect(() => {
    if (emailEnviado === null && volvioAlMail.current) setFocus('email')
  }, [emailEnviado, setFocus])

  if (cargando) return <Cargando />
  // Ya tenía sesión al entrar: directo a donde iba.
  if (usuario && !ingresando) return <Navigate to={destinoTrasIngreso(usuario, volver)} replace />

  return (
    <section className="mx-auto flex w-full max-w-[480px] flex-col gap-6 px-5 py-4">
      {emailEnviado === null ? (
        <AppHeader title={nombreBarberia ?? 'BarberYA'} backTo={rutaDeVueltaSegura(volver) ?? '/'} />
      ) : (
        <AppHeader title={nombreBarberia ?? 'BarberYA'} onBack={cambiarMail} />
      )}

      {emailEnviado !== null ? (
        <PasoCodigo email={emailEnviado} onCambiarMail={cambiarMail} ingresar={ingresar} />
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <h1 className="font-titulo text-titulo leading-tight font-bold">Ingresá para sacar turno</h1>
            <p className="text-[15px] text-texto-suave">
              Con tu cuenta de BarberYA reservás en cualquier barbería.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <BotonGoogle
              onCredential={(credential) => google.mutate(credential)}
              ocupado={google.isPending}
            />
            <AvisoError>{errorGoogle}</AvisoError>
          </div>

          <div className="flex items-center gap-3 text-detalle" aria-hidden>
            <span className="flex-1 border-t border-borde" />o con tu mail
            <span className="flex-1 border-t border-borde" />
          </div>

          <form onSubmit={handleSubmit(pedirCodigo)} noValidate className="flex flex-col gap-4">
            <TextField
              label="Mail"
              type="email"
              autoComplete="email"
              placeholder="tu@email.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <AvisoError>{errors.root?.message}</AvisoError>
            <Button type="submit" fullWidth loading={isSubmitting} disabled={espera.activa}>
              {espera.activa ? `Probá de nuevo en ${espera.texto}` : 'Enviarme un código'}
            </Button>
          </form>
        </>
      )}
    </section>
  )
}

/** Nombre de la barbería de la que viene el cliente, para el encabezado. Si no se puede obtener, null. */
function useNombreBarberia(volver: string | null): string | null {
  const slug = slugDeVolver(volver)
  const { data } = useQuery({
    queryKey: ['barberia-publica', slug],
    queryFn: () => clienteApi.barberiaPublica(slug ?? ''),
    enabled: slug !== null,
    staleTime: 5 * 60 * 1000,
    retry: false,
  })
  return slug !== null ? (data?.nombre ?? null) : null
}
