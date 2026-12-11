import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Scissors } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { esApiError } from '../../api/errors'
import type { ActualizarServicioRequest, ServicioResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import {
  Button,
  Card,
  cx,
  EmptyState,
  ICON_PROPS,
  Modal,
  Spinner,
  Switch,
  TextField,
  useToast,
} from '../../components/ui'
import { aplicarErrorApi } from '../../lib/errores'
import { formatoPrecio, precioParaEditar } from '../../lib/formatoPrecio'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { useActualizarServicio, useCambiarActivoServicio, useCrearServicio, useServicios } from './consultas'
import { servicioEsquema, type ServicioFormulario, type ServicioValidado } from './esquemas'
import { PantallaPanel } from './PantallaPanel'

const CAMPOS = ['nombre', 'descripcion', 'duracionMin', 'precio'] as const

const MENSAJE_GENERICO = 'No pudimos guardar el cambio. Probá de nuevo.'

/** Servicio que se está editando en el modal ('nuevo' para el alta). */
type EnModal = ServicioResponse | 'nuevo' | null

/** Mis servicios (diseño D5): lista con precio y duración, pausar/reactivar con el Switch y alta/edición en un modal. */
export function ServiciosPage() {
  const servicios = useServicios()
  const [enModal, setEnModal] = useState<EnModal>(null)

  const botonAgregar = (
    <Button fullWidth iconLeft={<Plus {...ICON_PROPS} aria-hidden />} onClick={() => setEnModal('nuevo')}>
      Agregar servicio
    </Button>
  )

  return (
    <PantallaPanel
      titulo="Mis servicios"
      bajada="Lo que reservan tus clientes"
      volverA="/panel/configuracion"
    >
      {servicios.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : servicios.isError ? (
        <ErrorDeCarga error={servicios.error} onReintentar={() => void servicios.refetch()} />
      ) : servicios.data.length === 0 ? (
        <EmptyState
          icon={<Scissors {...ICON_PROPS} aria-hidden />}
          title="Todavía no cargaste servicios"
          text="Sumá lo que ofrecés, con su duración y precio, para que tus clientes puedan reservar."
          action={botonAgregar}
        />
      ) : (
        <>
          <Card padding="none">
            <ul className="divide-y divide-borde">
              {servicios.data.map((servicio) => (
                <FilaServicio key={servicio.id} servicio={servicio} onEditar={() => setEnModal(servicio)} />
              ))}
            </ul>
          </Card>
          {botonAgregar}
        </>
      )}

      <Modal
        open={enModal !== null}
        onClose={() => setEnModal(null)}
        title={enModal === 'nuevo' ? 'Nuevo servicio' : 'Editar servicio'}
      >
        {/* El Modal solo monta el contenido abierto: el formulario arranca limpio cada vez. */}
        {enModal !== null && (
          <FormularioServicio
            servicio={enModal === 'nuevo' ? null : enModal}
            onListo={() => setEnModal(null)}
          />
        )}
      </Modal>
    </PantallaPanel>
  )
}

function FilaServicio({ servicio, onEditar }: { servicio: ServicioResponse; onEditar: () => void }) {
  const { toast } = useToast()
  const cambiarActivo = useCambiarActivoServicio()
  // Mientras va el pedido, el Switch muestra el estado pedido.
  const activo = cambiarActivo.isPending ? cambiarActivo.variables.activo : servicio.activo

  async function cambiar(nuevo: boolean) {
    try {
      await cambiarActivo.mutateAsync({ id: servicio.id, activo: nuevo })
      toast({
        tipo: 'exito',
        mensaje: nuevo ? `${servicio.nombre} vuelve a estar disponible` : `Pausamos ${servicio.nombre}`,
      })
    } catch (e) {
      // Incluye el 409 al reactivar: ya hay otro servicio activo con ese nombre.
      toast({ tipo: 'error', mensaje: esApiError(e) ? e.detail : MENSAJE_GENERICO })
    }
  }

  return (
    <li className="flex items-center gap-2 pr-4">
      <button
        type="button"
        onClick={onEditar}
        // Sin esto el nombre sale pegado ("Corte30 min · $ 8.000"): alcanza con el del servicio.
        aria-label={servicio.nombre}
        className={cx(
          'flex min-h-16 min-w-0 flex-1 flex-col justify-center px-4 py-3 text-left transition hover:bg-neutro-bg',
          'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-texto',
        )}
      >
        <span className={cx('truncate font-medium', servicio.activo ? 'text-texto' : 'text-apagado')}>
          {servicio.nombre}
        </span>
        <span className="text-[14px] text-texto">
          {servicio.duracionMin} min · {formatoPrecio(servicio.precio)}
          {!servicio.activo && <span className="text-apagado"> · Pausado</span>}
        </span>
      </button>
      <Switch
        label={`Ofrecer ${servicio.nombre}`}
        hideLabel
        checked={activo}
        disabled={cambiarActivo.isPending}
        onCheckedChange={(nuevo) => void cambiar(nuevo)}
      />
    </li>
  )
}

/** Lo que cambió respecto del servicio guardado (el PATCH es parcial). */
function cambios(datos: ServicioValidado, servicio: ServicioResponse): ActualizarServicioRequest {
  const pedido: ActualizarServicioRequest = {}
  if (datos.nombre !== servicio.nombre) pedido.nombre = datos.nombre
  if (datos.descripcion !== (servicio.descripcion ?? '')) pedido.descripcion = datos.descripcion
  if (datos.duracionMin !== servicio.duracionMin) pedido.duracionMin = datos.duracionMin
  if (datos.precio !== servicio.precio) pedido.precio = datos.precio
  return pedido
}

function FormularioServicio({
  servicio,
  onListo,
}: {
  /** null: alta. */
  servicio: ServicioResponse | null
  onListo: () => void
}) {
  const { toast } = useToast()
  const espera = useEsperaReintento()
  const crear = useCrearServicio()
  const actualizar = useActualizarServicio()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ServicioFormulario, unknown, ServicioValidado>({
    resolver: zodResolver(servicioEsquema),
    defaultValues: servicio
      ? {
          nombre: servicio.nombre,
          descripcion: servicio.descripcion ?? '',
          duracionMin: String(servicio.duracionMin),
          precio: precioParaEditar(servicio.precio),
        }
      : { nombre: '', descripcion: '', duracionMin: '', precio: '' },
  })

  async function enviar(datos: ServicioValidado) {
    try {
      if (servicio) {
        const pedido = cambios(datos, servicio)
        if (Object.keys(pedido).length === 0) {
          toast({ tipo: 'info', mensaje: 'No hay cambios para guardar' })
          return
        }
        await actualizar.mutateAsync({ id: servicio.id, datos: pedido })
        toast({ tipo: 'exito', mensaje: 'Guardamos los cambios' })
      } else {
        const { descripcion, ...resto } = datos
        await crear.mutateAsync(descripcion ? { ...resto, descripcion } : resto)
        toast({ tipo: 'exito', mensaje: `Agregamos ${datos.nombre}` })
      }
      onListo()
    } catch (e) {
      // El único 409 de servicios es el nombre repetido entre los activos (el backend no manda codigo).
      if (esApiError(e) && e.status === 409) {
        setError('nombre', { message: e.detail }, { shouldFocus: true })
        return
      }
      espera.iniciar(aplicarErrorApi(e, setError, CAMPOS))
    }
  }

  const guardando = crear.isPending || actualizar.isPending

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
      <TextField
        label="Nombre"
        placeholder="Corte, barba, corte y barba…"
        error={errors.nombre?.message}
        {...register('nombre')}
      />
      <TextField
        label="Descripción (opcional)"
        multiline
        rows={3}
        error={errors.descripcion?.message}
        {...register('descripcion')}
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Duración (minutos)"
          inputMode="numeric"
          placeholder="45"
          error={errors.duracionMin?.message}
          {...register('duracionMin')}
        />
        <TextField
          label="Precio"
          inputMode="decimal"
          prefix="$"
          placeholder="8000"
          error={errors.precio?.message}
          {...register('precio')}
        />
      </div>

      <AvisoError>{errors.root?.message}</AvisoError>
      <Button type="submit" fullWidth loading={guardando} disabled={espera.esperando}>
        {espera.esperando
          ? `Probá de nuevo en ${espera.texto}`
          : servicio
            ? 'Guardar cambios'
            : 'Agregar servicio'}
      </Button>
      <Button variant="ghost" fullWidth onClick={onListo}>
        Cancelar
      </Button>
    </form>
  )
}
