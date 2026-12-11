import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarOff, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { esApiError } from '../../api/errors'
import type { BloqueoCreadoResponse, BloqueoResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import {
  Button,
  Caption,
  Card,
  EmptyState,
  ICON_PROPS,
  Modal,
  Spinner,
  Switch,
  TextField,
  useToast,
} from '../../components/ui'
import { aplicarErrorApi } from '../../lib/errores'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { nombreZona } from '../../lib/zonasHorarias'
import { pedidoBloqueo, rangoProximos, textoBloqueo, type FormularioBloqueo } from './bloqueos'
import { useBarberia, useBloqueos, useBorrarBloqueo, useCrearBloqueo } from './consultas'
import { bloqueoEsquema } from './esquemas'
import { PantallaPanel } from './PantallaPanel'

const CAMPOS = ['inicio', 'fin', 'motivo'] as const

const MENSAJE_GENERICO = 'No pudimos guardar el cambio. Probá de nuevo.'

const mensajeError = (e: unknown) => (esApiError(e) ? e.detail : MENSAJE_GENERICO)

/** Bloqueos de agenda: los próximos, alta (con aviso si pisa turnos) y borrado. Fechas en la zona de la barbería. */
export function BloqueosPage() {
  const barberia = useBarberia()
  return (
    <PantallaPanel
      titulo="Bloqueos"
      bajada="Días y horarios en que no tomás turnos"
      volverA="/panel/horarios"
    >
      {barberia.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : barberia.isError ? (
        <ErrorDeCarga error={barberia.error} onReintentar={() => void barberia.refetch()} />
      ) : (
        <ContenidoBloqueos zona={barberia.data.zonaHoraria} />
      )}
    </PantallaPanel>
  )
}

function ContenidoBloqueos({ zona }: { zona: string }) {
  const { toast } = useToast()
  // El rango se fija al entrar: si cambiara en cada render, cambiaría la clave de la consulta.
  const [rango] = useState(() => rangoProximos(new Date()))
  const bloqueos = useBloqueos(rango.desde, rango.hasta)
  const borrar = useBorrarBloqueo()
  const [creando, setCreando] = useState(false)
  const [aviso, setAviso] = useState<BloqueoCreadoResponse | null>(null)
  const [aBorrar, setABorrar] = useState<BloqueoResponse | null>(null)

  function creado(bloqueo: BloqueoCreadoResponse) {
    setCreando(false)
    if (bloqueo.turnosAfectados > 0) setAviso(bloqueo)
    else toast({ tipo: 'exito', mensaje: 'Bloqueamos esos días' })
  }

  async function deshacer() {
    if (!aviso) return
    try {
      await borrar.mutateAsync(aviso.id)
      toast({ tipo: 'exito', mensaje: 'Deshicimos el bloqueo' })
      setAviso(null)
    } catch (e) {
      toast({ tipo: 'error', mensaje: mensajeError(e) })
    }
  }

  async function confirmarBorrado() {
    if (!aBorrar) return
    try {
      await borrar.mutateAsync(aBorrar.id)
      toast({ tipo: 'exito', mensaje: 'Borramos el bloqueo' })
    } catch (e) {
      toast({ tipo: 'error', mensaje: mensajeError(e) })
    }
    setABorrar(null)
  }

  const botonCrear = (
    <Button fullWidth iconLeft={<Plus {...ICON_PROPS} aria-hidden />} onClick={() => setCreando(true)}>
      Bloquear días
    </Button>
  )

  const turnos =
    aviso?.turnosAfectados === 1 ? '1 turno confirmado' : `${aviso?.turnosAfectados} turnos confirmados`

  return (
    <>
      {bloqueos.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : bloqueos.isError ? (
        <ErrorDeCarga error={bloqueos.error} onReintentar={() => void bloqueos.refetch()} />
      ) : bloqueos.data.length === 0 ? (
        <EmptyState
          icon={<CalendarOff {...ICON_PROPS} aria-hidden />}
          title="No tenés días bloqueados"
          text="Bloqueá tus vacaciones o francos y nadie va a poder reservar en esos días."
          action={botonCrear}
        />
      ) : (
        <>
          <Caption>Los de los próximos 3 meses · Horario de {nombreZona(zona)}</Caption>
          <Card padding="none">
            <ul className="divide-y divide-borde">
              {bloqueos.data.map((bloqueo) => {
                const texto = textoBloqueo(bloqueo, zona)
                return (
                  <li key={bloqueo.id} className="flex items-center gap-2 py-2 pr-2 pl-4">
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="font-medium">{texto}</span>
                      {bloqueo.motivo && <span className="truncate text-detalle">{bloqueo.motivo}</span>}
                    </div>
                    <Button
                      variant="ghost"
                      aria-label={`Borrar bloqueo: ${texto}`}
                      onClick={() => setABorrar(bloqueo)}
                      className="shrink-0 px-3"
                    >
                      <Trash2 {...ICON_PROPS} aria-hidden />
                    </Button>
                  </li>
                )
              })}
            </ul>
          </Card>
          {botonCrear}
        </>
      )}

      <Modal open={creando} onClose={() => setCreando(false)} title="Nuevo bloqueo">
        {creando && (
          <FormularioNuevoBloqueo zona={zona} onCreado={creado} onCancelar={() => setCreando(false)} />
        )}
      </Modal>

      <Modal
        open={aviso !== null}
        onClose={() => setAviso(null)}
        title="Ojo con tus turnos"
        footer={
          <>
            <Button fullWidth onClick={() => setAviso(null)} disabled={borrar.isPending}>
              Dejarlo
            </Button>
            <Button variant="secondary" fullWidth loading={borrar.isPending} onClick={() => void deshacer()}>
              Deshacer
            </Button>
          </>
        }
      >
        <p>Este bloqueo se pisa con {turnos}. No se cancelaron: avisales a tus clientes.</p>
      </Modal>

      <Modal
        open={aBorrar !== null}
        onClose={() => setABorrar(null)}
        title="¿Borrar este bloqueo?"
        footer={
          <>
            <Button fullWidth loading={borrar.isPending} onClick={() => void confirmarBorrado()}>
              Borrar
            </Button>
            <Button variant="ghost" fullWidth onClick={() => setABorrar(null)}>
              Cancelar
            </Button>
          </>
        }
      >
        {aBorrar && (
          <p>{textoBloqueo(aBorrar, zona)}. Tus clientes van a poder volver a reservar en ese horario.</p>
        )}
      </Modal>
    </>
  )
}

function FormularioNuevoBloqueo({
  zona,
  onCreado,
  onCancelar,
}: {
  zona: string
  onCreado: (bloqueo: BloqueoCreadoResponse) => void
  onCancelar: () => void
}) {
  const espera = useEsperaReintento()
  const crear = useCrearBloqueo()
  const esquema = useMemo(() => bloqueoEsquema(zona), [zona])

  const {
    control,
    register,
    handleSubmit,
    setError,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<FormularioBloqueo>({
    resolver: zodResolver(esquema),
    defaultValues: { diaCompleto: true, inicio: '', fin: '', motivo: '' },
  })
  const diaCompleto = useWatch({ control, name: 'diaCompleto' })

  async function enviar(datos: FormularioBloqueo) {
    try {
      onCreado(await crear.mutateAsync(pedidoBloqueo(datos, zona)))
    } catch (e) {
      espera.iniciar(aplicarErrorApi(e, setError, CAMPOS))
    }
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
      <Controller
        control={control}
        name="diaCompleto"
        render={({ field }) => (
          <Switch
            label="Todo el día"
            checked={field.value}
            onCheckedChange={(nuevo) => {
              field.onChange(nuevo)
              // Cambia el tipo de campo (fecha o fecha y hora): lo escrito ya no sirve.
              setValue('inicio', '')
              setValue('fin', '')
              clearErrors(['inicio', 'fin'])
            }}
          />
        )}
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          key={`inicio-${diaCompleto}`}
          label={diaCompleto ? 'Desde' : 'Inicio'}
          type={diaCompleto ? 'date' : 'datetime-local'}
          step={diaCompleto ? undefined : 300}
          error={errors.inicio?.message}
          {...register('inicio')}
        />
        <TextField
          key={`fin-${diaCompleto}`}
          label={diaCompleto ? 'Hasta (inclusive)' : 'Fin'}
          type={diaCompleto ? 'date' : 'datetime-local'}
          step={diaCompleto ? undefined : 300}
          error={errors.fin?.message}
          {...register('fin')}
        />
      </div>
      <Caption className="-mt-2">Horario de {nombreZona(zona)}</Caption>
      <TextField
        label="Motivo (opcional)"
        placeholder="Vacaciones, franco, trámite…"
        error={errors.motivo?.message}
        {...register('motivo')}
      />

      <AvisoError>{errors.root?.message}</AvisoError>
      <Button type="submit" fullWidth loading={crear.isPending} disabled={espera.esperando}>
        {espera.esperando ? `Probá de nuevo en ${espera.texto}` : 'Bloquear'}
      </Button>
      <Button variant="ghost" fullWidth onClick={onCancelar}>
        Cancelar
      </Button>
    </form>
  )
}
