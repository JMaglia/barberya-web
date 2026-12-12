import { z } from 'zod'
import { normalizarPrecio } from '../../lib/formatoPrecio'
import { SLUG_FORMATO, SLUG_LARGO_MAX, SLUG_LARGO_MIN } from '../../lib/slug'
import { TELEFONO_FORMATO } from '../../lib/validaciones'
import { esSlugReservado } from '../../routes/slugsReservados'
import {
  BLOQUEO_ANTICIPACION_MAX_DIAS,
  BLOQUEO_DURACION_MAX_DIAS,
  BLOQUEO_MOTIVO_MAX,
  instantesBloqueo,
  MS_POR_DIA,
} from './bloqueos'
import { validarSemana } from './horarios'

// Piezas de validación compartidas. Los textos son los mismos que los @NotBlank/@Size/@Email del backend.

export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 72

const MENSAJE_LARGO_PASSWORD = `La contraseña tiene que tener entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres`

/** Contraseña nueva (registro y restablecer): 8 a 72, como BCrypt en el backend. */
export const passwordNueva = z
  .string()
  .min(1, 'Ingresá una contraseña')
  .min(PASSWORD_MIN, MENSAJE_LARGO_PASSWORD)
  .max(PASSWORD_MAX, MENSAJE_LARGO_PASSWORD)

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

/**
 * Importe en pesos escrito por el barbero (texto) → número > 0 con hasta 2 decimales. Acepta coma decimal y punto
 * de miles (ver normalizarPrecio). `nombre` va en minúscula en "Ingresá el precio" y con mayúscula al empezar.
 */
function importeCampo(nombre: string, Nombre: string) {
  return z
    .string()
    .trim()
    .min(1, `Ingresá ${nombre}`)
    .transform((texto, ctx) => {
      const normal = normalizarPrecio(texto)
      if (normal === null) {
        ctx.addIssue({ code: 'custom', message: `${Nombre} no es válido` })
        return z.NEVER
      }
      if ((normal.split('.')[1] ?? '').length > 2) {
        ctx.addIssue({ code: 'custom', message: `${Nombre} puede tener hasta 2 decimales` })
        return z.NEVER
      }
      return Number(normal)
    })
    .pipe(z.number().gt(0, `${Nombre} tiene que ser mayor a 0`))
}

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
  precio: importeCampo('el precio', 'El precio'),
})

/** Lo que escribe el barbero (texto). */
export type ServicioFormulario = z.input<typeof servicioEsquema>
/** Lo que sale validado (duración y precio como números). */
export type ServicioValidado = z.output<typeof servicioEsquema>

/** Semana de Mis horarios: las reglas entre franjas están en validarSemana (mismas que ValidadorHorarios). */
export const semanaEsquema = z
  .object({
    dias: z.array(
      z.object({
        diaSemana: z.number(),
        abierto: z.boolean(),
        franjas: z.array(z.object({ horaInicio: z.string(), horaFin: z.string() })),
      }),
    ),
  })
  .superRefine(validarSemana)

/**
 * Cliente nuevo al cargar un turno (B7): mismos mensajes que ClienteNuevoRequest. El backend acepta el celular vacío,
 * pero acá es obligatorio (sin él no hay WhatsApp ni se vincula después con la cuenta).
 */
export const clienteNuevoEsquema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, 'Ingresá el nombre del cliente')
    .max(80, 'El nombre puede tener hasta 80 caracteres'),
  telefono: z
    .string()
    .trim()
    .min(1, 'Ingresá el celular del cliente')
    .regex(TELEFONO_FORMATO, 'El celular no es válido'),
  email: z
    .string()
    .trim()
    .max(255, 'El mail puede tener hasta 255 caracteres')
    .refine((mail) => mail === '' || z.email().safeParse(mail).success, 'El mail no es válido'),
})

export const NOTAS_CLIENTE_MAX = 1000

const notasClienteCampo = z
  .string()
  .trim()
  .max(NOTAS_CLIENTE_MAX, `Las notas pueden tener hasta ${NOTAS_CLIENTE_MAX} caracteres`)

/**
 * Ficha de cliente (alta y edición desde Clientes): los mismos campos y mensajes que B7, más las notas
 * (CrearClienteRequest / ActualizarClienteRequest). El celular es obligatorio, como en B7.
 */
export const clienteEsquema = clienteNuevoEsquema.extend({ notas: notasClienteCampo })

export type ClienteFormulario = z.input<typeof clienteEsquema>
export type ClienteValidado = z.output<typeof clienteEsquema>

/** Notas de la ficha (B9). */
export const notasClienteEsquema = z.object({ notas: notasClienteCampo })

export type NotasClienteFormulario = z.input<typeof notasClienteEsquema>

export const NOTAS_TURNO_MAX = 500

/** Ficha elegida en la búsqueda (ClienteBusquedaResponse). */
const clienteElegido = z.object({ id: z.number(), nombre: z.string(), telefono: z.string().nullable() })

/**
 * Turno cargado a mano. `cliente` (ficha existente) y `clienteNuevo` van exactamente uno, como pide
 * CargarTurnoRequest (el error queda en `cliente`, igual que `errores.cliente` del backend). En "Llegó sin turno"
 * (`sinTurno`) no se elige día ni horario: el inicio es ahora.
 */
export function turnoManualEsquema(modo: 'cargar' | 'sinTurno') {
  return z
    .object({
      cliente: clienteElegido.nullable(),
      clienteNuevo: clienteNuevoEsquema.nullable(),
      servicioId: z.number().nullable(),
      dia: z.string(),
      hora: z.string(),
      notas: z.string().max(NOTAS_TURNO_MAX, `Las notas pueden tener hasta ${NOTAS_TURNO_MAX} caracteres`),
    })
    .superRefine((datos, ctx) => {
      const error = (campo: 'cliente' | 'servicioId' | 'hora', message: string) =>
        ctx.addIssue({ code: 'custom', message, path: [campo] })
      if ((datos.cliente === null) === (datos.clienteNuevo === null))
        error('cliente', 'Elegí un cliente o cargá uno nuevo')
      if (datos.servicioId === null) error('servicioId', 'Elegí un servicio')
      if (modo === 'cargar' && !(/^\d{2}:\d{2}$/.test(datos.hora) && esFechaValida(datos.dia)))
        error('hora', 'Elegí un horario')
    })
}

const esFechaValida = (fecha: string) => /^\d{4}-\d{2}-\d{2}$/.test(fecha)

/** Lo que maneja el formulario. */
export type TurnoManualFormulario = z.input<ReturnType<typeof turnoManualEsquema>>
/** Lo que sale validado (textos recortados). */
export type TurnoManualValidado = z.output<ReturnType<typeof turnoManualEsquema>>

/**
 * Bloqueo de agenda, con fechas en la zona de la barbería. Mismas reglas y mensajes que CrearBloqueoRequest y
 * BloqueoService. `ahora` se puede fijar en los tests.
 */
export function bloqueoEsquema(zona: string, ahora: () => Date = () => new Date()) {
  return z
    .object({
      diaCompleto: z.boolean(),
      inicio: z.string().min(1, 'Ingresá el inicio del bloqueo'),
      fin: z.string().min(1, 'Ingresá el fin del bloqueo'),
      motivo: z
        .string()
        .max(BLOQUEO_MOTIVO_MAX, `El motivo puede tener hasta ${BLOQUEO_MOTIVO_MAX} caracteres`),
    })
    .superRefine((datos, ctx) => {
      const instantes = instantesBloqueo(datos, zona)
      if (!instantes) return
      const inicio = Date.parse(instantes.inicio)
      const fin = Date.parse(instantes.fin)
      const momento = ahora().getTime()
      const error = (campo: 'inicio' | 'fin', message: string) =>
        ctx.addIssue({ code: 'custom', message, path: [campo] })
      if (fin <= inicio) error('fin', 'El fin tiene que ser posterior al inicio')
      else if (fin <= momento) error('fin', 'El bloqueo ya terminó: el fin tiene que ser futuro')
      else if (inicio > momento + BLOQUEO_ANTICIPACION_MAX_DIAS * MS_POR_DIA)
        error('inicio', 'El bloqueo puede empezar como mucho dentro de un año')
      else if (fin - inicio > BLOQUEO_DURACION_MAX_DIAS * MS_POR_DIA)
        error('fin', `Un bloqueo puede durar hasta ${BLOQUEO_DURACION_MAX_DIAS} días`)
    })
}

export const GASTO_DESCRIPCION_MAX = 200
/** @Digits(integer = 10) del backend. */
const MONTO_MAX = 9_999_999_999.99

/**
 * Gasto variable (alta y edición): mismos mensajes que CrearGastoRequest. Los campos son texto y salen como números;
 * la cantidad y el proveedor son opcionales (vacíos → null).
 */
export const gastoEsquema = z.object({
  descripcion: z
    .string()
    .trim()
    .min(1, 'Ingresá qué se compró')
    .max(GASTO_DESCRIPCION_MAX, `La descripción puede tener hasta ${GASTO_DESCRIPCION_MAX} caracteres`),
  monto: importeCampo('el monto', 'El monto').pipe(
    z.number().max(MONTO_MAX, 'El monto puede tener hasta 10 cifras enteras'),
  ),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ingresá la fecha'),
  categoriaId: z.string().min(1, 'Elegí una categoría').transform(Number),
  cantidad: z
    .string()
    .trim()
    .regex(/^\d*$/, 'Ingresá la cantidad sin decimales')
    .transform((texto) => (texto === '' ? null : Number(texto)))
    .refine((cantidad) => cantidad === null || cantidad > 0, 'La cantidad tiene que ser mayor a 0'),
  proveedorId: z.string().transform((texto) => (texto === '' ? null : Number(texto))),
})

export type GastoFormulario = z.input<typeof gastoEsquema>
export type GastoValidado = z.output<typeof gastoEsquema>

export const CATEGORIA_GASTO_MAX = 60

/** Categoría de gasto (alta y renombrar): mismos mensajes que CategoriaGastoRequest. */
export const categoriaGastoEsquema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, 'Ingresá el nombre de la categoría')
    .max(CATEGORIA_GASTO_MAX, `El nombre puede tener hasta ${CATEGORIA_GASTO_MAX} caracteres`),
})

export type CategoriaGastoFormulario = z.infer<typeof categoriaGastoEsquema>

const montoGastoCampo = importeCampo('el monto', 'El monto').pipe(
  z.number().max(MONTO_MAX, 'El monto puede tener hasta 10 cifras enteras'),
)

/** Día del mes de un fijo: 1 a 28, para que exista en todos los meses (CrearGastoFijoRequest). */
export const DIA_FIJO_MIN = 1
export const DIA_FIJO_MAX = 28
const MENSAJE_DIA_FIJO = `El día del mes tiene que ser entre ${DIA_FIJO_MIN} y ${DIA_FIJO_MAX}`

/** Gasto fijo (alta y edición): mismos mensajes que CrearGastoFijoRequest. */
export const gastoFijoEsquema = z.object({
  concepto: z
    .string()
    .trim()
    .min(1, 'Ingresá el concepto')
    .max(GASTO_DESCRIPCION_MAX, `El concepto puede tener hasta ${GASTO_DESCRIPCION_MAX} caracteres`),
  monto: montoGastoCampo,
  diaDelMes: z
    .string()
    .trim()
    .min(1, 'Ingresá el día del mes')
    .regex(/^\d+$/, MENSAJE_DIA_FIJO)
    .transform(Number)
    .pipe(z.number().min(DIA_FIJO_MIN, MENSAJE_DIA_FIJO).max(DIA_FIJO_MAX, MENSAJE_DIA_FIJO)),
})

export type GastoFijoFormulario = z.input<typeof gastoFijoEsquema>
export type GastoFijoValidado = z.output<typeof gastoFijoEsquema>

/** Pago de un fijo: monto y fecha (que el mes sea el que se paga lo valida el backend, 400 en `fecha`). */
export const pagoFijoEsquema = z.object({
  monto: montoGastoCampo,
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ingresá la fecha'),
})

export type PagoFijoFormulario = z.input<typeof pagoFijoEsquema>
export type PagoFijoValidado = z.output<typeof pagoFijoEsquema>

export const PROVEEDOR_NOMBRE_MAX = 120
export const PROVEEDOR_RUBRO_MAX = 80
export const PROVEEDOR_TELEFONO_MAX = 30
export const PROVEEDOR_EMAIL_MAX = 255
export const PROVEEDOR_NOTAS_MAX = 1000

/** Proveedor (alta y edición): mismos mensajes que CrearProveedorRequest. Los opcionales vacíos quedan en "". */
export const proveedorEsquema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, 'Ingresá el nombre del proveedor')
    .max(PROVEEDOR_NOMBRE_MAX, `El nombre puede tener hasta ${PROVEEDOR_NOMBRE_MAX} caracteres`),
  rubro: z
    .string()
    .trim()
    .max(PROVEEDOR_RUBRO_MAX, `El rubro puede tener hasta ${PROVEEDOR_RUBRO_MAX} caracteres`),
  telefono: z
    .string()
    .trim()
    .max(PROVEEDOR_TELEFONO_MAX, `El teléfono puede tener hasta ${PROVEEDOR_TELEFONO_MAX} caracteres`),
  email: z
    .string()
    .trim()
    .max(PROVEEDOR_EMAIL_MAX, `El mail puede tener hasta ${PROVEEDOR_EMAIL_MAX} caracteres`)
    .refine((mail) => mail === '' || z.email().safeParse(mail).success, 'El mail no es válido'),
  notas: z
    .string()
    .trim()
    .max(PROVEEDOR_NOTAS_MAX, `Las notas pueden tener hasta ${PROVEEDOR_NOTAS_MAX} caracteres`),
})

export type ProveedorFormulario = z.infer<typeof proveedorEsquema>
