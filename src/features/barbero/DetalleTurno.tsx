import { MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { esApiError } from '../../api/errors'
import type { TurnoAgendaResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { Avatar, Button, buttonClassName, Caption, Chip, ICON_PROPS, useToast } from '../../components/ui'
import { partesEnZona } from '../../lib/fechasEnZona'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { linkWhatsApp } from '../../lib/whatsapp'
import { accionesDe, cierraDetalle, estadoDe, mensajeWhatsApp, textoDia } from './agenda'
import { useCambiarEstadoTurno, type AccionTurno } from './consultas'

const MENSAJE_GENERICO = 'No pudimos guardar el cambio. Probá de nuevo.'

const EXITO: Record<AccionTurno, string> = {
  completar: 'Turno completado: registramos el cobro',
  ausente: 'Lo marcamos como que no vino',
  revertir: 'El turno volvió a confirmado',
  cancelar: 'Cancelamos el turno',
}

type DetalleTurnoProps = {
  turno: TurnoAgendaResponse
  zona: string
  nombreBarberia: string
  onCerrar: () => void
}

/** Detalle del turno (diseño B3): cliente, datos del turno y lo que se puede hacer según su estado. */
export function DetalleTurno({ turno, zona, nombreBarberia, onCerrar }: DetalleTurnoProps) {
  const { toast } = useToast()
  const cambiar = useCambiarEstadoTurno()
  const espera = useEsperaReintento()
  const [confirmandoCancelar, setConfirmandoCancelar] = useState(false)

  const inicio = partesEnZona(turno.inicio, zona)
  const fin = partesEnZona(turno.fin, zona)
  const estado = estadoDe(turno)
  const acciones = accionesDe(turno, new Date())
  const whatsapp = linkWhatsApp(turno.cliente.telefono, mensajeWhatsApp(turno, nombreBarberia, zona))
  const bloqueado = cambiar.isPending || espera.esperando

  async function ejecutar(accion: AccionTurno) {
    try {
      await cambiar.mutateAsync({ id: turno.id, accion })
      toast({ tipo: 'exito', mensaje: EXITO[accion] })
      setConfirmandoCancelar(false)
      if (accion === 'cancelar') onCerrar()
    } catch (e) {
      if (!esApiError(e)) {
        toast({ tipo: 'error', mensaje: MENSAJE_GENERICO })
        return
      }
      espera.iniciar(e)
      // El texto es siempre el `detail` del backend; el código decide si el detalle sigue teniendo sentido.
      toast({ tipo: 'error', mensaje: e.detail })
      setConfirmandoCancelar(false)
      if (cierraDetalle(e)) onCerrar()
    }
  }

  const cargando = (accion: AccionTurno) => cambiar.isPending && cambiar.variables.accion === accion

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <Avatar name={turno.cliente.nombre} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{turno.cliente.nombre}</p>
          <Caption>{turno.cliente.telefono ?? 'Sin celular'}</Caption>
        </div>
        <Chip variant={estado.variante}>{estado.texto}</Chip>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[15px]">
        <dt className="text-apagado">Servicio</dt>
        <dd>
          {turno.servicio.nombre} · {turno.servicio.duracionMin} min
        </dd>
        <dt className="text-apagado">Día</dt>
        <dd>{textoDia(inicio.fecha)}</dd>
        <dt className="text-apagado">Horario</dt>
        <dd>
          {inicio.hora} a {fin.hora}
        </dd>
        <dt className="text-apagado">Precio</dt>
        <dd>{formatoPrecio(turno.precio)}</dd>
      </dl>

      {whatsapp && (
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClassName('secondary', true)}
        >
          <MessageCircle {...ICON_PROPS} size={18} aria-hidden />
          Escribirle por WhatsApp
        </a>
      )}

      {espera.esperando && <AvisoError>Esperá {espera.texto} para probar de nuevo.</AvisoError>}

      {confirmandoCancelar ? (
        <div className="flex flex-col gap-3 rounded-swatch bg-aviso-bg p-4">
          <p className="font-semibold text-aviso">¿Cancelar el turno?</p>
          <p className="text-[15px] text-texto-suave">
            No se puede deshacer: el horario queda libre. Acordate de avisarle a {turno.cliente.nombre}.
          </p>
          <Button
            fullWidth
            loading={cargando('cancelar')}
            disabled={bloqueado}
            onClick={() => void ejecutar('cancelar')}
          >
            Sí, cancelar turno
          </Button>
          <Button
            variant="ghost"
            fullWidth
            disabled={bloqueado}
            onClick={() => setConfirmandoCancelar(false)}
          >
            Volver
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {acciones.includes('completar') && (
            <>
              <Button
                fullWidth
                loading={cargando('completar')}
                disabled={bloqueado}
                onClick={() => void ejecutar('completar')}
              >
                Completar
              </Button>
              <Caption className="-mt-1 text-center">
                Registra el cobro de {formatoPrecio(turno.precio)}.
              </Caption>
            </>
          )}
          {acciones.includes('ausente') && (
            <Button
              variant="secondary"
              fullWidth
              loading={cargando('ausente')}
              disabled={bloqueado}
              onClick={() => void ejecutar('ausente')}
            >
              No vino
            </Button>
          )}
          {acciones.includes('revertir') && (
            <>
              <Button
                variant="secondary"
                fullWidth
                loading={cargando('revertir')}
                disabled={bloqueado}
                onClick={() => void ejecutar('revertir')}
              >
                Volver a confirmado
              </Button>
              <Caption className="-mt-1 text-center">
                {turno.estado === 'COMPLETADO'
                  ? 'Se borra el cobro de este turno.'
                  : 'El turno vuelve a ocupar su horario.'}
              </Caption>
            </>
          )}
          {acciones.includes('cancelar') && (
            <>
              <Caption className="text-center">
                Cuando empiece, lo vas a poder completar o marcar que no vino.
              </Caption>
              <Button
                variant="ghost"
                fullWidth
                disabled={bloqueado}
                onClick={() => setConfirmandoCancelar(true)}
              >
                Cancelar turno
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
