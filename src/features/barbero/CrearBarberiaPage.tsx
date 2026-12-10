import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Gift } from 'lucide-react'
import { useState, type ChangeEvent } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate } from 'react-router'
import { z } from 'zod'
import { esApiError } from '../../api/errors'
import { useAuth } from '../../auth/useAuth'
import { Button, Card, Caption, ICON_PROPS, Label, SelectField, Steps, TextField } from '../../components/ui'
import { esSlugReservado } from '../../routes/slugsReservados'
import type { CrearBarberiaRequest } from '../../api/types'
import { barberoApi } from './api'
import { AvisoError } from './AvisoError'
import { aplicarErrorApi } from './errores'
import { TELEFONO_FORMATO } from './esquemas'
import { PantallaAcceso } from './PantallaAcceso'
import { SLUG_FORMATO, SLUG_LARGO_MAX, SLUG_LARGO_MIN, slugDesdeNombre } from './slugDesdeNombre'
import { useEsperaReintento } from './useEsperaReintento'
import { IDS_ZONAS, ZONA_POR_DEFECTO, ZONAS_HORARIAS } from './zonasHorarias'

const MENSAJE_LARGO_SLUG = `El link tiene que tener entre ${SLUG_LARGO_MIN} y ${SLUG_LARGO_MAX} caracteres`

const esquema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, 'Ingresá el nombre de la barbería')
    .max(120, 'El nombre puede tener hasta 120 caracteres'),
  slug: z
    .string()
    .trim()
    .min(1, 'Elegí el link de tu barbería')
    .min(SLUG_LARGO_MIN, MENSAJE_LARGO_SLUG)
    .max(SLUG_LARGO_MAX, MENSAJE_LARGO_SLUG)
    .regex(SLUG_FORMATO, 'El link solo puede tener minúsculas, números y guiones')
    .refine((slug) => !esSlugReservado(slug), 'Ese link no está disponible'),
  telefono: z
    .string()
    .trim()
    .min(1, 'Ingresá el teléfono de la barbería')
    .regex(TELEFONO_FORMATO, 'El teléfono no es válido'),
  zonaHoraria: z.enum(IDS_ZONAS, { error: 'La zona horaria no es válida' }),
})

type DatosBarberia = z.infer<typeof esquema>

const CAMPOS = ['nombre', 'slug', 'telefono', 'zonaHoraria'] as const

export type EstadoBarberiaCreada = { slug: string }

/** Alta de barbería (diseño AB1). Queda logueado como DUENO con el token de la respuesta, sin pasar por refresh. */
export function CrearBarberiaPage() {
  const { usuario, login } = useAuth()
  const navigate = useNavigate()
  const espera = useEsperaReintento()
  // Mientras no toque el link, se va armando solo con el nombre.
  const [slugEditado, setSlugEditado] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<DatosBarberia>({
    resolver: zodResolver(esquema),
    defaultValues: {
      nombre: '',
      slug: '',
      telefono: usuario?.telefono ?? '',
      zonaHoraria: ZONA_POR_DEFECTO,
    },
  })

  const crear = useMutation({
    mutationFn: async (datos: CrearBarberiaRequest) => {
      const respuesta = await barberoApi.crearBarberia(datos)
      // El token de la respuesta ya trae barberiaId y rol DUENO: no hace falta (ni conviene) refrescar.
      await login(respuesta.token)
      return respuesta
    },
  })

  async function enviar(datos: DatosBarberia) {
    try {
      const { barberia } = await crear.mutateAsync(datos)
      const estado: EstadoBarberiaCreada = { slug: barberia.slug }
      navigate('/panel/barberia-creada', { replace: true, state: estado })
    } catch (e) {
      // 409: el link está en uso o reservado (el backend no manda codigo; en esta pantalla un 409 es el link).
      if (esApiError(e) && e.status === 409) {
        setError('slug', { message: e.detail }, { shouldFocus: true })
        return
      }
      espera.iniciar(aplicarErrorApi(e, setError, CAMPOS))
    }
  }

  // Ya tiene barbería (y no es la que se acaba de crear acá): al panel.
  if (usuario?.barberiaId != null && crear.isIdle) return <Navigate to="/panel" replace />

  return (
    <PantallaAcceso
      titulo="Creá tu barbería"
      bajada="En un minuto tenés tu link para que tus clientes reserven."
      encabezado={
        <div className="flex items-center gap-3">
          <Steps current={1} total={2} />
          <span aria-hidden>
            <Label>Paso 1 de 2</Label>
          </span>
        </div>
      }
    >
      <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
        <TextField
          label="Nombre de la barbería"
          autoComplete="organization"
          placeholder="Barbería Lucas"
          error={errors.nombre?.message}
          {...register('nombre', {
            onChange: (evento: ChangeEvent<HTMLInputElement>) => {
              if (!slugEditado) setValue('slug', slugDesdeNombre(evento.target.value))
            },
          })}
        />
        <TextField
          label="Tu link"
          prefix={`${window.location.host}/`}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="barberia-lucas"
          hint="Ponelo en la bio de Instagram. Si después lo cambiás, el link viejo deja de andar."
          error={errors.slug?.message}
          {...register('slug', { onChange: () => setSlugEditado(true) })}
        />
        <TextField
          label="Teléfono de la barbería"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="11 5555 5555"
          error={errors.telefono?.message}
          {...register('telefono')}
        />
        <SelectField label="Zona horaria" error={errors.zonaHoraria?.message} {...register('zonaHoraria')}>
          {ZONAS_HORARIAS.map((zona) => (
            <option key={zona.id} value={zona.id}>
              {zona.nombre} (GMT-3)
            </option>
          ))}
        </SelectField>

        <Card className="flex items-center gap-3">
          <Gift {...ICON_PROPS} aria-hidden className="shrink-0" />
          <div>
            <p className="text-[15px] font-bold">30 días gratis</p>
            <Caption>No te pedimos tarjeta para empezar.</Caption>
          </div>
        </Card>

        <AvisoError>{errors.root?.message}</AvisoError>
        <Button type="submit" fullWidth loading={isSubmitting} disabled={espera.esperando}>
          {espera.esperando ? `Probá de nuevo en ${espera.texto}` : 'Crear mi barbería'}
        </Button>
        <Caption className="text-center">
          Al crearla aceptás los términos y la política de privacidad.
        </Caption>
      </form>
    </PantallaAcceso>
  )
}
