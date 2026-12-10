import { z } from 'zod'

// Piezas de validación compartidas. Los textos son los mismos que los @NotBlank/@Size/@Email del backend.

export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 72

export const emailCampo = z
  .string()
  .trim()
  .min(1, 'Ingresá tu mail')
  .pipe(z.email('El mail no es válido').max(255, 'El mail puede tener hasta 255 caracteres'))

const MENSAJE_LARGO_PASSWORD = `La contraseña tiene que tener entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres`

/** Contraseña nueva (registro y restablecer): 8 a 72, como BCrypt en el backend. */
export const passwordNueva = z
  .string()
  .min(1, 'Ingresá una contraseña')
  .min(PASSWORD_MIN, MENSAJE_LARGO_PASSWORD)
  .max(PASSWORD_MAX, MENSAJE_LARGO_PASSWORD)

/** Mismo formato que validacion/Telefono.java (sin el vacío: acá el teléfono es obligatorio). */
export const TELEFONO_FORMATO = /^\+?[0-9 ()-]{8,29}$/
