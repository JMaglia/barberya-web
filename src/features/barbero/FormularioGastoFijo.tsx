import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { esApiError } from '../../api/errors'
import type { GastoFijoDelMes, GastoFijoResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { Button, TextField, useToast } from '../../components/ui'
import { aplicarErrorApi } from '../../lib/errores'
import { precioParaEditar } from '../../lib/formatoPrecio'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { useActualizarGastoFijo, useCrearGastoFijo } from './consultas'
import { gastoFijoEsquema, type GastoFijoFormulario, type GastoFijoValidado } from './esquemas'
import { cambiosGastoFijo } from './gastosFijos'

const CAMPOS = ['concepto', 'monto', 'diaDelMes'] as const

type FormularioGastoFijoProps = {
  /** null: alta. */
  fijo: GastoFijoDelMes | null
  onGuardado: (fijo: GastoFijoResponse) => void
  onCancelar?: () => void
}

/**
 * Formulario de gasto fijo (alta en Nuevo gasto y edición en el modal del fijo). Un 404 al editar (lo dieron de
 * baja) avisa con un toast: la lista se relee y el modal se cierra solo.
 */
export function FormularioGastoFijo({ fijo, onGuardado, onCancelar }: FormularioGastoFijoProps) {
  const { toast } = useToast()
  const espera = useEsperaReintento()
  const crear = useCrearGastoFijo()
  const actualizar = useActualizarGastoFijo()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<GastoFijoFormulario, unknown, GastoFijoValidado>({
    resolver: zodResolver(gastoFijoEsquema),
    defaultValues: fijo
      ? { concepto: fijo.concepto, monto: precioParaEditar(fijo.monto), diaDelMes: String(fijo.diaDelMes) }
      : { concepto: '', monto: '', diaDelMes: '' },
  })

  async function enviar(datos: GastoFijoValidado) {
    try {
      if (fijo) {
        const pedido = cambiosGastoFijo(datos, fijo)
        if (Object.keys(pedido).length === 0) {
          toast({ tipo: 'info', mensaje: 'No hay cambios para guardar' })
          return
        }
        const guardado = await actualizar.mutateAsync({ id: fijo.gastoFijoId, datos: pedido })
        toast({ tipo: 'exito', mensaje: 'Guardamos los cambios' })
        onGuardado(guardado)
      } else {
        onGuardado(await crear.mutateAsync(datos))
      }
    } catch (e) {
      if (fijo && esApiError(e) && e.status === 404) {
        toast({ tipo: 'error', mensaje: e.detail })
        return
      }
      espera.iniciar(aplicarErrorApi(e, setError, CAMPOS))
    }
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
      <TextField
        label="Concepto"
        placeholder="Alquiler, luz, internet…"
        error={errors.concepto?.message}
        {...register('concepto')}
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Monto"
          inputMode="decimal"
          prefix="$"
          placeholder="150000"
          error={errors.monto?.message}
          {...register('monto')}
        />
        <TextField
          label="Día del mes"
          inputMode="numeric"
          placeholder="10"
          hint="Del 1 al 28"
          error={errors.diaDelMes?.message}
          {...register('diaDelMes')}
        />
      </div>

      <AvisoError>{errors.root?.message}</AvisoError>
      <Button
        type="submit"
        fullWidth
        loading={crear.isPending || actualizar.isPending}
        disabled={espera.esperando}
      >
        {espera.esperando
          ? `Probá de nuevo en ${espera.texto}`
          : fijo
            ? 'Guardar cambios'
            : 'Guardar gasto fijo'}
      </Button>
      {onCancelar && (
        <Button variant="ghost" fullWidth onClick={onCancelar}>
          Cancelar
        </Button>
      )}
    </form>
  )
}
