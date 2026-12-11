import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { authApi } from '../../../api/auth'
import { esApiError } from '../../../api/errors'
import type { TokenResponse } from '../../../api/types'
import { AvisoError } from '../../../components/compartidos/AvisoError'
import { Button, TextField, useToast } from '../../../components/ui'
import { aplicarErrorApi } from '../../../lib/errores'
import { linkTexto } from '../../../lib/estilos'
import { CODIGO_LARGO, codigoEsquema, limpiarCodigo } from './esquemas'
import { useCuentaRegresiva } from './useCuentaRegresiva'

/** Espera antes de poder pedir otro código (si el backend no manda un Retry-After más largo). */
export const SEGUNDOS_REENVIO = 30

type PasoCodigoProps = {
  email: string
  onCambiarMail: () => void
  /** Guarda el token, carga /me y navega. */
  ingresar: (token: TokenResponse) => Promise<void>
}

type DatosCodigo = { codigo: string }

/** Segundo paso de /ingresar: el código de 6 dígitos que llegó por mail. Se envía solo al completar los 6. */
export function PasoCodigo({ email, onCambiarMail, ingresar }: PasoCodigoProps) {
  const { toast } = useToast()
  // El código recién se mandó: hay que esperar para reenviar.
  const reenvio = useCuentaRegresiva(SEGUNDOS_REENVIO)
  // 429 al verificar: no se puede volver a probar hasta que pase el Retry-After.
  const bloqueo = useCuentaRegresiva()
  const [reenviando, setReenviando] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    setValue,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<DatosCodigo>({ resolver: zodResolver(codigoEsquema), defaultValues: { codigo: '' } })

  // Al llegar a este paso, el foco va al campo del código.
  useEffect(() => setFocus('codigo'), [setFocus])

  async function verificar({ codigo }: DatosCodigo) {
    try {
      await ingresar(await authApi.verificarCodigo({ email, codigo, mantenerSesion: true }))
    } catch (e) {
      if (esApiError(e) && e.status === 401) {
        // "El código no es válido o venció": se borra para escribir el nuevo.
        setValue('codigo', '')
        setError('codigo', { message: e.detail }, { shouldFocus: true })
        return
      }
      bloqueo.desdeError(aplicarErrorApi(e, setError, ['codigo']))
    }
  }

  const campo = register('codigo', {
    // Sin maxLength en el input: cortaría un pegado como "123 456" antes de limpiarlo.
    setValueAs: limpiarCodigo,
  })

  async function reenviar() {
    setReenviando(true)
    clearErrors('root')
    try {
      await authApi.solicitarCodigo({ email })
      reenvio.esperar(SEGUNDOS_REENVIO)
      toast({ tipo: 'exito', mensaje: 'Te mandamos un código nuevo' })
      setFocus('codigo')
    } catch (e) {
      reenvio.desdeError(aplicarErrorApi(e, setError, []))
    } finally {
      setReenviando(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-titulo text-titulo leading-tight font-bold">Ingresá el código</h1>
        <p className="text-[15px] text-texto-suave">
          Te mandamos un código a <strong className="font-semibold break-all text-texto">{email}</strong>.
        </p>
        <button type="button" onClick={onCambiarMail} className={`${linkTexto} self-start text-[15px]`}>
          Cambiar mail
        </button>
      </div>

      <form onSubmit={handleSubmit(verificar)} noValidate className="flex flex-col gap-4">
        <TextField
          label="Código"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="000000"
          hint={`Son ${CODIGO_LARGO} números. Si no lo ves, revisá en spam.`}
          error={errors.codigo?.message}
          readOnly={bloqueo.activa}
          {...campo}
          onChange={async (evento) => {
            const limpio = limpiarCodigo(evento.target.value)
            evento.target.value = limpio
            await campo.onChange(evento)
            // Completo (escrito, pegado o autocompletado por el sistema): se envía solo.
            if (limpio.length === CODIGO_LARGO && !isSubmitting && !bloqueo.activa) {
              await handleSubmit(verificar)()
            }
          }}
        />
        <AvisoError>{errors.root?.message}</AvisoError>
        <Button type="submit" fullWidth loading={isSubmitting} disabled={bloqueo.activa}>
          {bloqueo.activa ? `Probá de nuevo en ${bloqueo.texto}` : 'Ingresar'}
        </Button>
        <Button variant="ghost" fullWidth onClick={reenviar} loading={reenviando} disabled={reenvio.activa}>
          {reenvio.activa ? `Reenviar código en ${reenvio.texto}` : 'Reenviar código'}
        </Button>
      </form>
    </div>
  )
}
