import { z } from 'zod'

export const emailCampo = z
  .string()
  .trim()
  .min(1, 'Ingresá tu mail')
  .pipe(z.email('El mail no es válido').max(255, 'El mail puede tener hasta 255 caracteres'))

/** Mismo formato que validacion/Telefono.java (sin el vacío: acá el teléfono es obligatorio). */
export const TELEFONO_FORMATO = /^\+?[0-9 ()-]{8,29}$/
