import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { authApi } from '../../../api/auth'
import type { MeResponse } from '../../../api/types'
import { QUERY_KEY_ME } from '../../../auth/AuthContext'
import { AvisoError } from '../../../components/compartidos/AvisoError'
import { Button, Modal, TextField, useToast } from '../../../components/ui'
import { aplicarErrorApi } from '../../../lib/errores'
import { perfilEsquema, type DatosPerfil } from '../auth/esquemas'

type EditarDatosModalProps = {
  open: boolean
  usuario: MeResponse
  onClose: () => void
}

/** Nombre y celular del cliente, con las mismas reglas que al completar el perfil. */
export function EditarDatosModal({ open, usuario, onClose }: EditarDatosModalProps) {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DatosPerfil>({
    resolver: zodResolver(perfilEsquema),
    values: { nombre: usuario.nombre ?? '', telefono: usuario.telefono ?? '' },
  })

  function cerrar() {
    reset()
    onClose()
  }

  async function guardar(datos: DatosPerfil) {
    try {
      // El apellido no se edita acá: se manda el que tiene para no perderlo.
      const me = await authApi.actualizarPerfil({ ...datos, apellido: usuario.apellido ?? undefined })
      queryClient.setQueryData(QUERY_KEY_ME, me)
      toast({ tipo: 'exito', mensaje: 'Guardamos tus datos' })
      onClose()
    } catch (e) {
      aplicarErrorApi(e, setError, ['nombre', 'telefono'])
    }
  }

  return (
    <Modal
      open={open}
      onClose={cerrar}
      title="Editar mis datos"
      footer={
        <>
          <Button variant="ghost" onClick={cerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="form-mis-datos" loading={isSubmitting}>
            Guardar
          </Button>
        </>
      }
    >
      <form id="form-mis-datos" onSubmit={handleSubmit(guardar)} noValidate className="flex flex-col gap-4">
        <TextField
          label="Nombre"
          autoComplete="name"
          error={errors.nombre?.message}
          {...register('nombre')}
        />
        <TextField
          label="Celular"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          hint="Con código de área."
          error={errors.telefono?.message}
          {...register('telefono')}
        />
        <AvisoError>{errors.root?.message}</AvisoError>
      </form>
    </Modal>
  )
}
