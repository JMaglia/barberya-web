import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { esApiError } from '../../api/errors'
import type { ActualizarBarberiaRequest, BarberiaResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { Button, Modal, SelectField, Spinner, TextField, useToast } from '../../components/ui'
import { aplicarErrorApi } from '../../lib/errores'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { ZONAS_HORARIAS } from '../../lib/zonasHorarias'
import { useActualizarBarberia, useBarberia } from './consultas'
import { nombreBarberiaCampo, slugCampo, telefonoBarberiaCampo } from './esquemas'
import { PantallaPanel } from './PantallaPanel'

const esquema = z.object({
  nombre: nombreBarberiaCampo,
  slug: slugCampo,
  telefono: telefonoBarberiaCampo,
  direccion: z.string().trim().max(200, 'La dirección puede tener hasta 200 caracteres'),
  zonaHoraria: z.string().min(1, 'La zona horaria no es válida'),
})

type DatosBarberia = z.infer<typeof esquema>

const CAMPOS = ['nombre', 'slug', 'telefono', 'direccion', 'zonaHoraria'] as const

const VOLVER_A = '/panel/configuracion'

/** Lo que cambió respecto de la barbería guardada (el PATCH es parcial). */
function cambios(datos: DatosBarberia, barberia: BarberiaResponse): ActualizarBarberiaRequest {
  const actuales: DatosBarberia = { ...barberia, direccion: barberia.direccion ?? '' }
  const pedido: ActualizarBarberiaRequest = {}
  for (const campo of CAMPOS) {
    if (datos[campo] !== actuales[campo]) pedido[campo] = datos[campo]
  }
  return pedido
}

/** Datos y link de la barbería: nombre, link (slug), teléfono, dirección y zona horaria. */
export function DatosBarberiaPage() {
  const barberia = useBarberia()
  return (
    <PantallaPanel titulo="Datos y link" bajada="Lo que ven tus clientes de tu barbería" volverA={VOLVER_A}>
      {barberia.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : barberia.isError ? (
        <ErrorDeCarga error={barberia.error} onReintentar={() => void barberia.refetch()} />
      ) : (
        <FormularioDatos barberia={barberia.data} />
      )}
    </PantallaPanel>
  )
}

function FormularioDatos({ barberia }: { barberia: BarberiaResponse }) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const espera = useEsperaReintento()
  const actualizar = useActualizarBarberia()
  // Pedido en espera mientras se confirma el cambio de link.
  const [porConfirmar, setPorConfirmar] = useState<ActualizarBarberiaRequest | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DatosBarberia>({
    resolver: zodResolver(esquema),
    defaultValues: {
      nombre: barberia.nombre,
      slug: barberia.slug,
      telefono: barberia.telefono,
      direccion: barberia.direccion ?? '',
      zonaHoraria: barberia.zonaHoraria,
    },
  })

  // El backend acepta cualquier zona IANA: si la guardada no está en la lista, se muestra igual.
  const zonas = ZONAS_HORARIAS.some((zona) => zona.id === barberia.zonaHoraria)
    ? ZONAS_HORARIAS
    : [...ZONAS_HORARIAS, { id: barberia.zonaHoraria, nombre: barberia.zonaHoraria }]

  async function guardar(pedido: ActualizarBarberiaRequest) {
    try {
      await actualizar.mutateAsync(pedido)
      setPorConfirmar(null)
      toast({ tipo: 'exito', mensaje: 'Guardamos los cambios' })
      navigate(VOLVER_A)
    } catch (e) {
      setPorConfirmar(null)
      // El único 409 de PATCH /barberia es el link en uso o reservado (el backend no manda codigo).
      if (esApiError(e) && e.status === 409) {
        setError('slug', { message: e.detail }, { shouldFocus: true })
        return
      }
      espera.iniciar(aplicarErrorApi(e, setError, CAMPOS))
    }
  }

  function enviar(datos: DatosBarberia) {
    const pedido = cambios(datos, barberia)
    if (Object.keys(pedido).length === 0) {
      toast({ tipo: 'info', mensaje: 'No hay cambios para guardar' })
      return
    }
    // Cambiar el link rompe el viejo: se confirma antes de mandar.
    if (pedido.slug !== undefined) {
      setPorConfirmar(pedido)
      return
    }
    return guardar(pedido)
  }

  const linkViejo = `${window.location.host}/${barberia.slug}`

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
      <TextField
        label="Nombre de la barbería"
        autoComplete="organization"
        error={errors.nombre?.message}
        {...register('nombre')}
      />
      <TextField
        label="Tu link"
        prefix={`${window.location.host}/`}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        hint="Si lo cambiás, el link viejo deja de andar."
        error={errors.slug?.message}
        {...register('slug')}
      />
      <TextField
        label="Teléfono de la barbería"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        error={errors.telefono?.message}
        {...register('telefono')}
      />
      <TextField
        label="Dirección (opcional)"
        autoComplete="street-address"
        placeholder="Av. Rivadavia 5000, Caballito"
        error={errors.direccion?.message}
        {...register('direccion')}
      />
      <SelectField label="Zona horaria" error={errors.zonaHoraria?.message} {...register('zonaHoraria')}>
        {zonas.map((zona) => (
          <option key={zona.id} value={zona.id}>
            {zona.nombre}
          </option>
        ))}
      </SelectField>

      <AvisoError>{errors.root?.message}</AvisoError>
      <Button type="submit" fullWidth loading={actualizar.isPending} disabled={espera.esperando}>
        {espera.esperando ? `Probá de nuevo en ${espera.texto}` : 'Guardar cambios'}
      </Button>

      <Modal
        open={porConfirmar !== null}
        onClose={() => setPorConfirmar(null)}
        title="¿Cambiás tu link?"
        footer={
          <>
            <Button
              fullWidth
              loading={actualizar.isPending}
              onClick={() => porConfirmar && void guardar(porConfirmar)}
            >
              Cambiar link
            </Button>
            <Button variant="ghost" fullWidth onClick={() => setPorConfirmar(null)}>
              Cancelar
            </Button>
          </>
        }
      >
        <p>
          Tu link viejo <strong className="text-texto">{linkViejo}</strong> va a dejar de andar. Si lo
          compartiste en Instagram o WhatsApp, actualizalo.
        </p>
      </Modal>
    </form>
  )
}
