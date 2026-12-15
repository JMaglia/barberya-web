import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { CalendarCheck, CircleCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { FormProvider, useForm, useFormContext, useWatch, type FieldPath } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { esApiError } from '../../api/errors'
import type {
  BarberiaResponse,
  ClienteBusquedaResponse,
  FranjaHoraria,
  ServicioResponse,
} from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { Button, Caption, Card, ICON_PROPS, Steps, TextField, useToast } from '../../components/ui'
import { aplicarErrorApi } from '../../lib/errores'
import { instanteEnZona, partesEnZona } from '../../lib/fechasEnZona'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { textoDia } from './agenda'
import { CLAVES, useCargarTurno, useServicios } from './consultas'
import {
  NOTAS_TURNO_MAX,
  turnoManualEsquema,
  type TurnoManualFormulario,
  type TurnoManualValidado,
} from './esquemas'
import { PasoCliente } from './PasoCliente'
import { PasoHorario } from './PasoHorario'
import { PasoServicio } from './PasoServicio'
import { inicioAhora, pedidoTurno, serviciosActivos, textoAdvertencias } from './turnoManual'

export type ModoTurno = 'cargar' | 'sinTurno'

type Paso = 'cliente' | 'servicio' | 'horario' | 'notas'

const PASOS: Record<ModoTurno, Paso[]> = {
  cargar: ['cliente', 'servicio', 'horario', 'notas'],
  sinTurno: ['cliente', 'servicio', 'notas'],
}

/** Campos que valida "Siguiente" en cada paso. */
const CAMPOS_PASO: Record<Paso, FieldPath<TurnoManualFormulario>[]> = {
  cliente: ['cliente', 'clienteNuevo'],
  servicio: ['servicioId'],
  horario: ['hora'],
  notas: ['notas'],
}

/** Errores por campo del backend que se marcan en el formulario (los demás van como error general). */
const CAMPOS_API = [
  'cliente',
  'clienteNuevo.nombre',
  'clienteNuevo.telefono',
  'clienteNuevo.email',
  'servicioId',
  'notas',
] as const

/** Paso donde está un campo que vino con error del backend. */
function pasoDelCampo(campo: string): Paso | null {
  if (campo === 'cliente' || campo.startsWith('clienteNuevo')) return 'cliente'
  if (campo === 'servicioId') return 'servicio'
  if (campo === 'inicio') return 'horario'
  if (campo === 'notas') return 'notas'
  return null
}

type AsistenteTurnoProps = {
  modo: ModoTurno
  barberia: BarberiaResponse
  franjas: FranjaHoraria[]
  /** Día con el que arranca (el que se veía en la agenda), "YYYY-MM-DD". */
  diaInicial: string
  /** Hora ya elegida (al tocar un hueco libre de la agenda), "HH:mm". */
  horaInicial?: string
  /** Ficha ya elegida (al reservar desde la ficha del cliente). */
  clienteInicial?: ClienteBusquedaResponse | null
}

/**
 * Cargar turno (B5c) o "Llegó sin turno" (B6b), en pasos: cliente, servicio, día y horario (solo al cargar) y
 * notas. Al guardar vuelve a la agenda en el día del turno; las advertencias del backend van en un aviso.
 */
export function AsistenteTurno({
  modo,
  barberia,
  franjas,
  diaInicial,
  horaInicial = '',
  clienteInicial = null,
}: AsistenteTurnoProps) {
  const zona = barberia.zonaHoraria
  const pasos = PASOS[modo]
  const [indice, setIndice] = useState(0)
  const paso = pasos[indice]
  const hoy = partesEnZona(new Date(), zona).fecha
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const espera = useEsperaReintento()
  const cargar = useCargarTurno()
  const servicios = useServicios()

  const esquema = useMemo(() => turnoManualEsquema(modo), [modo])
  const form = useForm<TurnoManualFormulario, unknown, TurnoManualValidado>({
    resolver: zodResolver(esquema),
    defaultValues: {
      cliente: clienteInicial,
      clienteNuevo: null,
      servicioId: null,
      dia: diaInicial,
      hora: horaInicial,
      notas: '',
    },
  })
  const { control, trigger, handleSubmit, setError, register, formState } = form
  const servicioId = useWatch({ control, name: 'servicioId' })
  const servicio = serviciosActivos(servicios.data).find((s) => s.id === servicioId)

  const irA = (destino: Paso) => setIndice(Math.max(0, pasos.indexOf(destino)))

  async function siguiente() {
    if (await trigger(CAMPOS_PASO[paso], { shouldFocus: true })) setIndice((i) => i + 1)
  }

  async function enviar(datos: TurnoManualValidado) {
    const inicio =
      modo === 'cargar' ? instanteEnZona(datos.dia, datos.hora, zona) : inicioAhora(new Date(), zona).instante
    try {
      const respuesta = await cargar.mutateAsync(pedidoTurno(datos, inicio))
      toast({ tipo: 'exito', mensaje: modo === 'cargar' ? 'Turno cargado' : 'Servicio registrado' })
      const aviso = textoAdvertencias(respuesta.advertencias)
      if (aviso) toast({ tipo: 'info', mensaje: aviso })
      navigate(`/panel/agenda?dia=${partesEnZona(respuesta.turno.inicio, zona).fecha}`)
    } catch (e) {
      if (!esApiError(e)) throw e
      // Otro turno ocupa ese horario: se relee la agenda para que los huecos queden al día.
      if (e.codigo === 'HORARIO_OCUPADO') {
        void queryClient.invalidateQueries({ queryKey: CLAVES.agenda })
        if (modo === 'cargar') {
          setError('hora', { message: e.detail })
          irA('horario')
        } else {
          setError('root', { message: e.detail })
        }
        return
      }
      const errorInicio = e.errores.inicio
      if (errorInicio) {
        if (modo === 'cargar') {
          setError('hora', { message: errorInicio })
          irA('horario')
        } else {
          setError('root', { message: errorInicio })
        }
        return
      }
      espera.iniciar(aplicarErrorApi(e, setError, CAMPOS_API))
      const destino = Object.keys(e.errores)
        .map(pasoDelCampo)
        .find((p) => p !== null && pasos.includes(p))
      if (destino) irA(destino)
    }
  }

  const ultimo = indice === pasos.length - 1
  const ahora = inicioAhora(new Date(), zona)

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-5">
        <Steps current={indice + 1} total={pasos.length} />

        {paso === 'cliente' && <PasoCliente />}
        {paso === 'servicio' && (
          <PasoServicio titulo={modo === 'cargar' ? 'Servicio' : 'Servicio realizado'} />
        )}
        {paso === 'horario' && (
          <PasoHorario
            zona={zona}
            hoy={hoy}
            franjas={franjas}
            pausaEntreTurnosMin={barberia.pausaEntreTurnosMin}
            duracionMin={servicio?.duracionMin ?? 0}
          />
        )}
        {paso === 'notas' && (
          <>
            <Resumen modo={modo} hoyHora={ahora.hora} servicio={servicio} />
            <TextField
              label="Notas (opcional)"
              multiline
              rows={3}
              maxLength={NOTAS_TURNO_MAX}
              placeholder="Ej: degradado bajo, viene con el hijo"
              error={formState.errors.notas?.message}
              {...register('notas')}
            />
            <AvisoError>{formState.errors.root?.message}</AvisoError>
          </>
        )}

        <div className="flex flex-col gap-2">
          {ultimo ? (
            <Button
              type="submit"
              fullWidth
              loading={cargar.isPending}
              disabled={espera.esperando}
              iconLeft={
                modo === 'cargar' ? (
                  <CalendarCheck {...ICON_PROPS} aria-hidden />
                ) : (
                  <CircleCheck {...ICON_PROPS} aria-hidden />
                )
              }
            >
              {espera.esperando
                ? `Probá de nuevo en ${espera.texto}`
                : modo === 'cargar'
                  ? 'Reservar turno'
                  : 'Registrar servicio'}
            </Button>
          ) : (
            <Button fullWidth onClick={() => void siguiente()}>
              Siguiente
            </Button>
          )}
          {indice > 0 && (
            <Button variant="ghost" fullWidth onClick={() => setIndice((i) => i - 1)}>
              Atrás
            </Button>
          )}
        </div>
      </form>
    </FormProvider>
  )
}

/** Lo elegido, antes de confirmar: servicio, cuándo, cliente y precio. */
function Resumen({
  modo,
  hoyHora,
  servicio,
}: {
  modo: ModoTurno
  hoyHora: string
  servicio: ServicioResponse | undefined
}) {
  const { control } = useFormContext<TurnoManualFormulario>()
  const [cliente, clienteNuevo, dia, hora] = useWatch({
    control,
    name: ['cliente', 'clienteNuevo', 'dia', 'hora'],
  })
  const nombre = cliente?.nombre ?? clienteNuevo?.nombre.trim() ?? ''
  const cuando = modo === 'cargar' ? `${textoDia(dia)}, ${hora}` : `Se anota hoy, ${hoyHora}`
  return (
    <Card aria-label="Resumen" className="flex items-center justify-between gap-3">
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-semibold">
          {servicio?.nombre} · {cuando}
        </span>
        <Caption className="truncate">
          Con {nombre}
          {servicio && ` · ${servicio.duracionMin} min`}
          {clienteNuevo && ' (cliente nuevo)'}
        </Caption>
      </span>
      {servicio && (
        <span className="shrink-0 font-titulo text-xl font-bold">{formatoPrecio(servicio.precio)}</span>
      )}
    </Card>
  )
}
