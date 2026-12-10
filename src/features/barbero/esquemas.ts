import { z } from 'zod'
import { esSlugReservado } from '../../routes/slugsReservados'
import { SLUG_FORMATO, SLUG_LARGO_MAX, SLUG_LARGO_MIN } from './slugDesdeNombre'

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

const MENSAJE_LARGO_SLUG = `El link tiene que tener entre ${SLUG_LARGO_MIN} y ${SLUG_LARGO_MAX} caracteres`

/** Campos de la barbería (alta y edición): mismos mensajes que ActualizarBarberiaRequest del backend. */
export const nombreBarberiaCampo = z
  .string()
  .trim()
  .min(1, 'Ingresá el nombre de la barbería')
  .max(120, 'El nombre puede tener hasta 120 caracteres')

export const slugCampo = z
  .string()
  .trim()
  .min(1, 'Elegí el link de tu barbería')
  .min(SLUG_LARGO_MIN, MENSAJE_LARGO_SLUG)
  .max(SLUG_LARGO_MAX, MENSAJE_LARGO_SLUG)
  .regex(SLUG_FORMATO, 'El link solo puede tener minúsculas, números y guiones')
  .refine((slug) => !esSlugReservado(slug), 'Ese link no está disponible')

export const telefonoBarberiaCampo = z
  .string()
  .trim()
  .min(1, 'Ingresá el teléfono de la barbería')
  .regex(TELEFONO_FORMATO, 'El teléfono no es válido')
