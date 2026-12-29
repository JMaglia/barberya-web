import { useState } from 'react'
import { esApiError } from '../../api/errors'
import type { TurnoAgendaResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { Avatar, Button, buttonClassName, Caption, Chip, useToast } from '../../components/ui'
import { partesEnZona } from '../../lib/fechasEnZona'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { textoFecha } from '../../lib/textoFechas'
import { linkWhatsApp } from '../../lib/whatsapp'
import {
  accionesDe,
  cierraDetalle,
  estadoEnDetalle,
  mensajeErrorTurno,
  mensajeRecordatorio,
  mensajeWhatsApp,
  puedeRecordar,
  revertirDejaCompletado,
  textoDia,
} from './agenda'
import { useCambiarEstadoTurno, type AccionTurno } from './consultas'
import { IconoWhatsapp } from './iconos'

const MENSAJE_GENERICO = 'No pudimos guardar el cambio. Probá de nuevo.'

const EXITO: Record<AccionTurno, string> = {
  completar: 'Turno completado: registramos el cobro',
  ausente: 'Lo marcamos como que no vino',
  revertir: 'El turno volvió a confirmado',
  cancelar: 'Cancelamos el turno',
}

const EXITO_REVERTIR_A_COMPLETADO = 'El turno volvió a completado'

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
  const ahora = new Date()
  const estado = estadoEnDetalle(turno, ahora)
  const acciones = accionesDe(turno, ahora)
  // Sin "Completar" (ya terminó), "No vino" pasa a ser el botón principal.
  const noVinoPrincipal = !acciones.includes('completar')
  const aCompletado = revertirDejaCompletado(turno, ahora)
  const plazo = turno.ausenteHasta ? textoFecha(partesEnZona(turno.ausenteHasta, zona)) : null
  const whatsapp = linkWhatsApp(turno.cliente.telefono, mensajeWhatsApp(turno, nombreBarberia, zona))
  const recordatorio = puedeRecordar(turno, ahora)
    ? linkWhatsApp(turno.cliente.telefono, mensajeRecordatorio(turno, nombreBarberia, zona, ahora))
    : null
  const bloqueado = cambiar.isPending || espera.esperando

  async function ejecutar(accion: AccionTurno) {
    try {
      await cambiar.mutateAsync({ id: turno.id, accion })
      const mensaje = accion === 'revertir' && aCompletado ? EXITO_REVERTIR_A_COMPLETADO : EXITO[accion]
      toast({ tipo: 'exito', mensaje })
      setConfirmandoCancelar(false)
      if (accion === 'cancelar') onCerrar()
    } catch (e) {
      if (!esApiError(e)) {
        toast({ tipo: 'error', mensaje: MENSAJE_GENERICO })
        return
      }
      espera.iniciar(e)
      // El `codigo` decide el texto (si no es uno conocido, el `detail`) y si el detalle sigue teniendo sentido.
      toast({ tipo: 'error', mensaje: mensajeErrorTurno(e) })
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
        <div className="flex flex-col gap-3">
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClassName('secondary', true)}
          >
            <IconoWhatsapp size={18} />
            Escribirle por WhatsApp
          </a>
          {recordatorio && (
            <a
              href={recordatorio}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClassName('secondary', true)}
            >
              <IconoWhatsapp size={18} />
              Enviar recordatorio
            </a>
          )}
        </div>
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
            <>
              <Button
                variant={noVinoPrincipal ? 'primary' : 'secondary'}
                fullWidth
                loading={cargando('ausente')}
                disabled={bloqueado}
                onClick={() => void ejecutar('ausente')}
              >
                No vino
              </Button>
              {noVinoPrincipal && plazo && (
                <Caption className="-mt-1 text-center">Podés marcarlo hasta el {plazo}.</Caption>
              )}
            </>
          )}
          {acciones.includes('revertir') &&
            (turno.estado === 'AUSENTE' ? (
              <>
                <Button
                  fullWidth
                  loading={cargando('revertir')}
                  disabled={bloqueado}
                  onClick={() => void ejecutar('revertir')}
                >
                  Deshacer
                </Button>
                <Caption className="-mt-1 text-center">
                  {aCompletado
                    ? `Vuelve a completado y registra el cobro de ${formatoPrecio(turno.precio)}.`
                    : 'El turno vuelve a ocupar su horario.'}
                </Caption>
              </>
            ) : (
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
                <Caption className="-mt-1 text-center">Se borra el cobro de este turno.</Caption>
              </>
            ))}
          {acciones.includes('cancelar') && (
            <>
              <Caption className="text-center">
                Cuando empiece, lo vas a poder completar; si no viene, marcalo como que no vino.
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
