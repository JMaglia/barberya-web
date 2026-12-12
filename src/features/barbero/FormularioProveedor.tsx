import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { esApiError } from '../../api/errors'
import type { ProveedorResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { Button, TextField, useToast } from '../../components/ui'
import { aplicarErrorApi } from '../../lib/errores'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { useActualizarProveedor, useCrearProveedor } from './consultas'
import { proveedorEsquema, type ProveedorFormulario } from './esquemas'
import { cambiosProveedor, pedidoAltaProveedor, valoresProveedor } from './proveedores'

const CAMPOS = ['nombre', 'rubro', 'telefono', 'email', 'notas'] as const

type FormularioProveedorProps = {
  /** null: alta. */
  proveedor: ProveedorResponse | null
  onGuardado: (proveedor: ProveedorResponse) => void
  /** 404 al editar: ya no existe. */
  onNoEncontrado: () => void
  onCancelar: () => void
}

/** Alta y edición de un proveedor. Solo el nombre es obligatorio. */
export function FormularioProveedor({
  proveedor,
  onGuardado,
  onNoEncontrado,
  onCancelar,
}: FormularioProveedorProps) {
  const { toast } = useToast()
  const espera = useEsperaReintento()
  const crear = useCrearProveedor()
  const actualizar = useActualizarProveedor()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ProveedorFormulario>({
    resolver: zodResolver(proveedorEsquema),
    defaultValues: valoresProveedor(proveedor),
  })

  async function enviar(datos: ProveedorFormulario) {
    try {
      if (proveedor) {
        const pedido = cambiosProveedor(datos, proveedor)
        if (Object.keys(pedido).length === 0) {
          toast({ tipo: 'info', mensaje: 'No hay cambios para guardar' })
          return
        }
        const guardado = await actualizar.mutateAsync({ id: proveedor.id, datos: pedido })
        toast({ tipo: 'exito', mensaje: 'Guardamos los cambios' })
        onGuardado(guardado)
      } else {
        const creado = await crear.mutateAsync(pedidoAltaProveedor(datos))
        toast({ tipo: 'exito', mensaje: `Agregamos a ${creado.nombre}` })
        onGuardado(creado)
      }
    } catch (e) {
      if (proveedor && esApiError(e) && e.status === 404) {
        toast({ tipo: 'error', mensaje: e.detail })
        onNoEncontrado()
        return
      }
      espera.iniciar(aplicarErrorApi(e, setError, CAMPOS))
    }
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
      <TextField
        label="Nombre"
        placeholder="Distribuidora Sur"
        error={errors.nombre?.message}
        {...register('nombre')}
      />
      <TextField
        label="Rubro (opcional)"
        placeholder="Insumos, productos…"
        error={errors.rubro?.message}
        {...register('rubro')}
      />
      <TextField
        label="Teléfono (opcional)"
        type="tel"
        inputMode="tel"
        error={errors.telefono?.message}
        {...register('telefono')}
      />
      <TextField
        label="Mail (opcional)"
        type="email"
        inputMode="email"
        autoComplete="off"
        error={errors.email?.message}
        {...register('email')}
      />
      <TextField
        label="Notas (opcional)"
        multiline
        rows={3}
        error={errors.notas?.message}
        {...register('notas')}
      />

      <AvisoError>{errors.root?.message}</AvisoError>
      <Button
        type="submit"
        fullWidth
        loading={crear.isPending || actualizar.isPending}
        disabled={espera.esperando}
      >
        {espera.esperando
          ? `Probá de nuevo en ${espera.texto}`
          : proveedor
            ? 'Guardar cambios'
            : 'Guardar proveedor'}
      </Button>
      <Button variant="ghost" fullWidth onClick={onCancelar}>
        Cancelar
      </Button>
    </form>
  )
}
