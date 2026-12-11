import { useMutation } from '@tanstack/react-query'
import { CalendarPlus, Check, MapPin, SearchX } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { esApiError } from '../../../api/errors'
import type { TurnoClienteResponse } from '../../../api/types'
import { Cargando } from '../../../auth/RequireAuth'
import {
  AppShell,
  Button,
  buttonClassName,
  Caption,
  Card,
  EmptyState,
  ICON_PROPS,
  Label,
  Modal,
  useToast,
} from '../../../components/ui'
import { formatoPrecio } from '../../barbero/formatoPrecio'
import { clienteApi } from '../api'
import { useBarberiaPublica, useCancelarTurno, useMisTurnosProximos } from '../consultas'
import { descargarArchivo, urlComoLlegar } from './enlaces'
import { textoFechaLarga, zonaDe } from './fechas'

/**
 * /:slug/turno/:turnoId — turno recién reservado (diseño C5). Llega con el turno en el state de la navegación;
 * si se recarga, se busca entre los próximos del cliente (no hay GET de un turno por id).
 */
export function TurnoConfirmadoPage() {
  const { turnoId } = useParams()
  const id = Number(turnoId)
  const location = useLocation()
  const delEstado = (location.state as { turno?: TurnoClienteResponse } | null)?.turno
  const usarEstado = delEstado?.id === id
  const proximos = useMisTurnosProximos(!usarEstado)

  const turno = usarEstado ? delEstado : proximos.data?.contenido.find((t) => t.id === id)

  if (!turno) {
    if (proximos.isPending) return <Cargando />
    return (
      <AppShell>
        <EmptyState
          icon={<SearchX {...ICON_PROPS} />}
          title="No encontramos ese turno"
          text={
            proximos.isError && esApiError(proximos.error)
              ? proximos.error.detail
              : 'Puede que ya haya pasado o que lo hayas cancelado.'
          }
          action={
            <Link to="/mis-turnos" className={buttonClassName('secondary')}>
              Ver mis turnos
            </Link>
          }
        />
      </AppShell>
    )
  }
  return <Confirmado turno={turno} />
}

function Confirmado({ turno }: { turno: TurnoClienteResponse }) {
  const { toast } = useToast()
  const navigate = useNavigate()
  const [confirmandoCancelar, setConfirmandoCancelar] = useState(false)
  const cancelar = useCancelarTurno()
  const calendario = useMutation({
    mutationFn: () => clienteApi.calendarioIcs(turno.id),
    onSuccess: (blob) => descargarArchivo(blob, `turno-${turno.id}.ics`),
    onError: (error) =>
      toast({ tipo: 'error', mensaje: esApiError(error) ? error.detail : 'No pudimos bajar el archivo' }),
  })

  const { barberia } = turno
  // El turno no trae la zona: sale de los datos públicos de la barbería (casi siempre ya en caché).
  const zona = zonaDe(useBarberiaPublica(barberia.slug).data)
  // El momento en que se abrió la pantalla. Si vence el plazo con la pantalla abierta, el backend responde FUERA_DE_PLAZO.
  const [abiertaEn] = useState(() => Date.now())
  const cancelable = turno.estado === 'CONFIRMADO' && abiertaEn < Date.parse(turno.cancelableHasta)

  function confirmarCancelacion() {
    cancelar.mutate(turno.id, {
      onSuccess: () => {
        setConfirmandoCancelar(false)
        toast({ tipo: 'exito', mensaje: 'Cancelaste el turno' })
        void navigate(`/${barberia.slug}`, { replace: true })
      },
      onError: (error) => {
        setConfirmandoCancelar(false)
        toast({ tipo: 'error', mensaje: esApiError(error) ? error.detail : 'No pudimos cancelar el turno' })
      },
    })
  }

  return (
    <AppShell>
      <div className="flex flex-col items-center gap-3 pt-10 text-center">
        <div
          aria-hidden
          className="inline-flex size-16 items-center justify-center rounded-full bg-disponible-bg text-disponible"
        >
          <Check {...ICON_PROPS} size={32} />
        </div>
        <h1 className="font-titulo text-titulo leading-tight">¡Listo, tu turno está confirmado!</h1>
        <p className="text-texto-suave">Te esperamos en {barberia.nombre}.</p>
      </div>

      <Card className="mt-6 flex flex-col gap-4">
        <Dato titulo="Cuándo">{textoFechaLarga(turno.inicio, zona)}</Dato>
        <Dato titulo="Servicio">
          {turno.servicio.nombre} · {turno.servicio.duracionMin} min
        </Dato>
        <Dato titulo="Precio">{formatoPrecio(turno.precio)}</Dato>
        <Dato titulo="Dónde">
          {barberia.nombre}
          {barberia.direccion && <span className="block text-texto-suave">{barberia.direccion}</span>}
        </Dato>
      </Card>
      {cancelable && (
        <Caption className="mt-3 text-center">
          Podés cancelar hasta el {textoFechaLarga(turno.cancelableHasta, zona)}
        </Caption>
      )}

      <div className="mt-auto flex flex-col gap-3 pt-8">
        <Button
          variant="secondary"
          fullWidth
          loading={calendario.isPending}
          iconLeft={<CalendarPlus {...ICON_PROPS} aria-hidden />}
          onClick={() => calendario.mutate()}
        >
          Agregar al calendario
        </Button>
        {barberia.direccion && (
          <a
            href={urlComoLlegar(barberia.direccion)}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClassName('secondary', true)}
          >
            <MapPin {...ICON_PROPS} aria-hidden />
            Cómo llegar
          </a>
        )}
        <Link to="/mis-turnos" className={buttonClassName('ghost', true)}>
          Ver mis turnos
        </Link>
        <Link to={`/${barberia.slug}`} className={buttonClassName('ghost', true)}>
          Volver a la barbería
        </Link>
        {cancelable && (
          <Button variant="ghost" fullWidth onClick={() => setConfirmandoCancelar(true)}>
            Cancelar turno
          </Button>
        )}
      </div>

      <Modal
        open={confirmandoCancelar}
        onClose={() => setConfirmandoCancelar(false)}
        title="¿Cancelar el turno?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmandoCancelar(false)}>
              Volver
            </Button>
            <Button loading={cancelar.isPending} onClick={confirmarCancelacion}>
              Sí, cancelar
            </Button>
          </>
        }
      >
        <p className="text-texto-suave">
          {turno.servicio.nombre}, {textoFechaLarga(turno.inicio, zona)}. El horario queda libre para otra
          persona.
        </p>
      </Modal>
    </AppShell>
  )
}

function Dato({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div>
      <Label>{titulo}</Label>
      <p className="mt-1 font-medium">{children}</p>
    </div>
  )
}
