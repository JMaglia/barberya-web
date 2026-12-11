import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { FichaClienteResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { Button, Label, TextField, useToast } from '../../components/ui'
import { aplicarErrorApi } from '../../lib/errores'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { useActualizarCliente } from './consultas'
import { NOTAS_CLIENTE_MAX, notasClienteEsquema, type NotasClienteFormulario } from './esquemas'

const CAMPOS = ['notas'] as const

/** "Notas del cliente" (B9): un PATCH con solo `notas` (vacías se borran). */
export function NotasCliente({ cliente }: { cliente: FichaClienteResponse }) {
  const { toast } = useToast()
  const espera = useEsperaReintento()
  const actualizar = useActualizarCliente()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<NotasClienteFormulario>({
    resolver: zodResolver(notasClienteEsquema),
    defaultValues: { notas: cliente.notas ?? '' },
  })

  async function guardar({ notas }: NotasClienteFormulario) {
    try {
      const ficha = await actualizar.mutateAsync({ id: cliente.id, datos: { notas } })
      reset({ notas: ficha.notas ?? '' })
      toast({ tipo: 'exito', mensaje: 'Guardamos las notas' })
    } catch (e) {
      espera.iniciar(aplicarErrorApi(e, setError, CAMPOS))
    }
  }

  return (
    <form onSubmit={handleSubmit(guardar)} noValidate className="flex flex-col gap-3">
      <Label as="h2">Notas del cliente</Label>
      <TextField
        label="Notas"
        multiline
        rows={4}
        maxLength={NOTAS_CLIENTE_MAX}
        placeholder="Ej: degradado bajo, le gusta charlar de fútbol"
        error={errors.notas?.message}
        {...register('notas')}
      />
      <AvisoError>{errors.root?.message}</AvisoError>
      <Button
        type="submit"
        variant="secondary"
        fullWidth
        loading={actualizar.isPending}
        disabled={espera.esperando || !isDirty}
      >
        {espera.esperando ? `Probá de nuevo en ${espera.texto}` : 'Guardar notas'}
      </Button>
    </form>
  )
}
