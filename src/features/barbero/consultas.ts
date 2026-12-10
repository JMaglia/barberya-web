import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ActualizarBarberiaRequest, BarberiaResponse } from '../../api/types'
import { barberoApi } from './api'

/** Claves de TanStack Query del panel del barbero. */
export const CLAVES = {
  barberia: ['barberia'] as const,
}

/** Datos y reglas de la barbería del barbero logueado. */
export function useBarberia() {
  return useQuery({ queryKey: CLAVES.barberia, queryFn: barberoApi.obtenerBarberia })
}

/** PATCH de la barbería: deja la respuesta en la caché y la invalida para que la vuelvan a pedir. */
export function useActualizarBarberia() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (datos: ActualizarBarberiaRequest) => barberoApi.actualizarBarberia(datos),
    onSuccess: (barberia: BarberiaResponse) => {
      queryClient.setQueryData(CLAVES.barberia, barberia)
      // Sin await: la pantalla no espera la nueva lectura para seguir.
      void queryClient.invalidateQueries({ queryKey: CLAVES.barberia })
    },
  })
}
