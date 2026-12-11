import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { ActualizarClienteRequest, CrearClienteRequest, FichaClienteResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { Button, Modal, TextField, useToast } from '../../components/ui'
import { aplicarErrorApi } from '../../lib/errores'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { useActualizarCliente, useCrearCliente } from './consultas'
import {
  clienteEsquema,
  NOTAS_CLIENTE_MAX,
  type ClienteFormulario,
  type ClienteValidado,
} from './esquemas'

const CAMPOS = ['nombre', 'telefono', 'email', 'notas'] as const

type ModalClienteProps = {
  open: boolean
  /** null: alta de una ficha nueva. */
  cliente: FichaClienteResponse | null
  onClose: () => void
  /** Después de guardar, con la ficha que devolvió el backend. */
  onGuardado: (ficha: FichaClienteResponse) => void
}

/** Alta (con notas) o edición de los datos de una ficha, en un modal. */
export function ModalCliente({ open, cliente, onClose, onGuardado }: ModalClienteProps) {
  return (
    <Modal open={open} onClose={onClose} title={cliente ? 'Editar cliente' : 'Nuevo cliente'}>
      {/* El Modal solo monta el contenido abierto: el formulario arranca limpio cada vez. */}
      <FormularioCliente cliente={cliente} onCancelar={onClose} onGuardado={onGuardado} />
    </Modal>
  )
}

/** Alta: los opcionales vacíos no se mandan. */
function pedidoAlta({ nombre, telefono, email, notas }: ClienteValidado): CrearClienteRequest {
  return { nombre, telefono, ...(email && { email }), ...(notas && { notas }) }
}

/** Edición: solo lo que cambió (el PATCH es parcial; un mail vacío lo borra). Las notas se editan aparte. */
function pedidoEdicion(datos: ClienteValidado, cliente: FichaClienteResponse): ActualizarClienteRequest {
  const pedido: ActualizarClienteRequest = {}
  if (datos.nombre !== cliente.nombre) pedido.nombre = datos.nombre
  if (datos.telefono !== (cliente.telefono ?? '')) pedido.telefono = datos.telefono
  if (datos.email !== (cliente.email ?? '')) pedido.email = datos.email
  return pedido
}

function FormularioCliente({
  cliente,
  onCancelar,
  onGuardado,
}: {
  cliente: FichaClienteResponse | null
  onCancelar: () => void
  onGuardado: (ficha: FichaClienteResponse) => void
}) {
  const { toast } = useToast()
  const espera = useEsperaReintento()
  const crear = useCrearCliente()
  const actualizar = useActualizarCliente()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ClienteFormulario, unknown, ClienteValidado>({
    resolver: zodResolver(clienteEsquema),
    defaultValues: {
      nombre: cliente?.nombre ?? '',
      telefono: cliente?.telefono ?? '',
      email: cliente?.email ?? '',
      notas: cliente?.notas ?? '',
    },
  })

  async function enviar(datos: ClienteValidado) {
    try {
      if (cliente) {
        const pedido = pedidoEdicion(datos, cliente)
        if (Object.keys(pedido).length === 0) {
          toast({ tipo: 'info', mensaje: 'No hay cambios para guardar' })
          onCancelar()
          return
        }
        const ficha = await actualizar.mutateAsync({ id: cliente.id, datos: pedido })
        toast({ tipo: 'exito', mensaje: 'Guardamos los cambios' })
        onGuardado(ficha)
      } else {
        const ficha = await crear.mutateAsync(pedidoAlta(datos))
        toast({ tipo: 'exito', mensaje: `Agregamos a ${ficha.nombre}` })
        onGuardado(ficha)
      }
    } catch (e) {
      espera.iniciar(aplicarErrorApi(e, setError, CAMPOS))
    }
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
      <TextField
        label="Nombre y apellido"
        placeholder="Ej: Juan Pérez"
        autoComplete="off"
        error={errors.nombre?.message}
        {...register('nombre')}
      />
      <TextField
        label="Celular"
        type="tel"
        inputMode="tel"
        placeholder="Ej: 11 1234-5678"
        autoComplete="off"
        error={errors.telefono?.message}
        {...register('telefono')}
      />
      <TextField
        label="Mail (opcional)"
        type="email"
        placeholder="Ej: juanperez@email.com"
        autoComplete="off"
        error={errors.email?.message}
        {...register('email')}
      />
      {!cliente && (
        <TextField
          label="Notas (opcional)"
          multiline
          rows={3}
          maxLength={NOTAS_CLIENTE_MAX}
          placeholder="Ej: degradado bajo, no le gusta la máquina"
          error={errors.notas?.message}
          {...register('notas')}
        />
      )}

      <AvisoError>{errors.root?.message}</AvisoError>
      <Button
        type="submit"
        fullWidth
        loading={crear.isPending || actualizar.isPending}
        disabled={espera.esperando}
      >
        {espera.esperando
          ? `Probá de nuevo en ${espera.texto}`
          : cliente
            ? 'Guardar cambios'
            : 'Agregar cliente'}
      </Button>
      <Button variant="ghost" fullWidth onClick={onCancelar}>
        Cancelar
      </Button>
    </form>
  )
}
