import { CalendarPlus, Check, MapPin, SearchX } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useNavigationType, useParams } from 'react-router'
import { esApiError } from '../../../api/errors'
import type { TurnoClienteResponse } from '../../../api/types'
import { Cargando } from '../../../auth/RequireAuth'
import { PopupAgregarAInicio } from '../../../components/compartidos/PopupAgregarAInicio'
import {
  AppShell,
  Button,
  buttonClassName,
  Caption,
  Card,
  cx,
  EmptyState,
  ICON_PROPS,
  Label,
} from '../../../components/ui'
import { CLASE_TARJETA_COMPU } from '../../../lib/estilos'
import { formatoPrecio } from '../../../lib/formatoPrecio'
import { useMisTurnosProximos } from '../consultas'
import { CLASE_AVISO } from '../turnos/estilos'
import { sePuedeCancelar } from '../turnos/misTurnos'
import { ModalCancelarTurno } from '../turnos/ModalCancelarTurno'
import { useAgregarAlCalendario } from '../turnos/useAgregarAlCalendario'
import { useAhora } from '../turnos/useAhora'
import { urlComoLlegar } from './enlaces'
import { textoTurnoLargo } from './fechas'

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
  // El navegador conserva el state al recargar o volver atrás (POP): ahí ya no es recién reservado.
  const recienReservado = useNavigationType() !== 'POP' && usarEstado
  const proximos = useMisTurnosProximos(!usarEstado)

  const turno = usarEstado ? delEstado : proximos.data?.contenido.find((t) => t.id === id)

  if (!turno) {
    if (proximos.isPending) return <Cargando />
    return (
      <AppShell variant="page">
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
  return <Confirmado turno={turno} recienReservado={recienReservado} />
}

function Confirmado({ turno, recienReservado }: { turno: TurnoClienteResponse; recienReservado: boolean }) {
  const navigate = useNavigate()
  const [aCancelar, setACancelar] = useState<TurnoClienteResponse | null>(null)
  const calendario = useAgregarAlCalendario()
  const ahora = useAhora()
  const { barberia } = turno
  const cancelable = sePuedeCancelar(turno, ahora)

  return (
    <AppShell variant="page">
      <div className={cx('flex flex-1 flex-col', CLASE_TARJETA_COMPU)}>
        <div className="flex flex-col items-center gap-3 pt-10 text-center lg:pt-2">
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
          <Dato titulo="Cuándo">{textoTurnoLargo(turno.inicio)}</Dato>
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
            Podés cancelar hasta el {textoTurnoLargo(turno.cancelableHasta)}
          </Caption>
        )}

        <div className="mt-auto flex flex-col gap-3 pt-8">
          <Button
            variant="secondary"
            fullWidth
            loading={calendario.isPending}
            iconLeft={<CalendarPlus {...ICON_PROPS} aria-hidden />}
            onClick={() => calendario.mutate(turno.id)}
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
            <Button variant="ghost" fullWidth className={CLASE_AVISO} onClick={() => setACancelar(turno)}>
              Cancelar turno
            </Button>
          )}
        </div>
      </div>

      {recienReservado && <PopupAgregarAInicio titulo="Tené tus turnos a mano" ruta="/mis-turnos" />}
      <ModalCancelarTurno
        turno={aCancelar}
        onClose={() => setACancelar(null)}
        onCancelado={() => void navigate(`/${barberia.slug}`, { replace: true })}
      />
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
