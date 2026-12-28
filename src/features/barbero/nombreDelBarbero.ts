import type { MeResponse } from '../../api/types'

/** Nombre y apellido del barbero; si no los cargó, su mail. */
export const nombreDelBarbero = (usuario: Pick<MeResponse, 'nombre' | 'apellido' | 'email'> | null) =>
  [usuario?.nombre, usuario?.apellido].filter(Boolean).join(' ') || (usuario?.email ?? '')
