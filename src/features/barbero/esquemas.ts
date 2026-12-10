import { z } from 'zod'
import { esSlugReservado } from '../../routes/slugsReservados'
import { normalizarPrecio } from './formatoPrecio'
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

/** Duración de un servicio: 5 a 480, múltiplo de 5 (CrearServicioRequest). */
export const DURACION_MIN = 5
export const DURACION_MAX = 480
const MENSAJE_RANGO_DURACION = `La duración va de ${DURACION_MIN} a ${DURACION_MAX} minutos`

/**
 * Formulario de servicio (alta y edición). Los campos son texto (como los escribe el barbero) y salen como números;
 * mismos mensajes que CrearServicioRequest. El precio acepta coma decimal y punto de miles (ver normalizarPrecio).
 */
export const servicioEsquema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, 'Ingresá el nombre del servicio')
    .max(80, 'El nombre puede tener hasta 80 caracteres'),
  descripcion: z.string().trim().max(500, 'La descripción puede tener hasta 500 caracteres'),
  duracionMin: z
    .string()
    .trim()
    .min(1, 'Ingresá la duración')
    .regex(/^\d+$/, 'Ingresá la duración en minutos, sin decimales')
    .transform(Number)
    .pipe(
      z
        .number()
        .min(DURACION_MIN, MENSAJE_RANGO_DURACION)
        .max(DURACION_MAX, MENSAJE_RANGO_DURACION)
        .refine((minutos) => minutos % 5 === 0, 'La duración tiene que ser múltiplo de 5'),
    ),
  precio: z
    .string()
    .trim()
    .min(1, 'Ingresá el precio')
    .transform((texto, ctx) => {
      const normal = normalizarPrecio(texto)
      if (normal === null) {
        ctx.addIssue({ code: 'custom', message: 'El precio no es válido' })
        return z.NEVER
      }
      if ((normal.split('.')[1] ?? '').length > 2) {
        ctx.addIssue({ code: 'custom', message: 'El precio puede tener hasta 2 decimales' })
        return z.NEVER
      }
      return Number(normal)
    })
    .pipe(z.number().gt(0, 'El precio tiene que ser mayor a 0')),
})

/** Lo que escribe el barbero (texto). */
export type ServicioFormulario = z.input<typeof servicioEsquema>
/** Lo que sale validado (duración y precio como números). */
export type ServicioValidado = z.output<typeof servicioEsquema>
