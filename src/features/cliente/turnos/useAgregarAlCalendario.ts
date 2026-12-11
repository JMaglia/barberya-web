import { useMutation } from '@tanstack/react-query'
import { esApiError } from '../../../api/errors'
import { useToast } from '../../../components/ui'
import { clienteApi } from '../api'
import { descargarArchivo } from '../reserva/enlaces'

/** Baja el .ics de un turno (con token) y lo guarda como turno-{id}.ics. Si falla, avisa con un toast. */
export function useAgregarAlCalendario() {
  const { toast } = useToast()
  return useMutation({
    mutationFn: (id: number) => clienteApi.calendarioIcs(id),
    onSuccess: (blob, id) => descargarArchivo(blob, `turno-${id}.ics`),
    onError: (error) =>
      toast({ tipo: 'error', mensaje: esApiError(error) ? error.detail : 'No pudimos bajar el archivo' }),
  })
}
