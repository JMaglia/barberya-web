import { z } from 'zod'
import { TELEFONO_FORMATO } from '../../../lib/validaciones'

// Mismos mensajes que VerificarCodigoRequest y ActualizarPerfilRequest del backend.

export const CODIGO_LARGO = 6

export const codigoEsquema = z.object({
  codigo: z
    .string()
    .min(1, 'Ingresá el código')
    .regex(new RegExp(`^\\d{${CODIGO_LARGO}}$`), `El código tiene ${CODIGO_LARGO} números`),
})

export const perfilEsquema = z.object({
  nombre: z.string().trim().min(1, 'Ingresá tu nombre').max(80, 'El nombre puede tener hasta 80 caracteres'),
  telefono: z.string().trim().min(1, 'Ingresá tu celular').regex(TELEFONO_FORMATO, 'El celular no es válido'),
})

export type DatosPerfil = z.infer<typeof perfilEsquema>

/** Deja solo los dígitos (hasta 6). Así pegar "123 456" o "123-456" también sirve. */
export function limpiarCodigo(texto: string): string {
  return texto.replace(/\D/g, '').slice(0, CODIGO_LARGO)
}
