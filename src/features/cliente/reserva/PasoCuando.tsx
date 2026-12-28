import { CalendarX } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { esApiError } from '../../../api/errors'
import type { BarberiaPublicaResponse, ServicioPublicoResponse } from '../../../api/types'
import { useIrAIngresar } from '../../../auth/useIrAIngresar'
import { rutaCompletarPerfil } from '../../../auth/rutaDeVuelta'
import {
  Button,
  Chip,
  cx,
  EmptyState,
  ICON_PROPS,
  Label,
  SelectableChip,
  Spinner,
  Steps,
  useToast,
} from '../../../components/ui'
import { AvisoError } from '../../../components/compartidos/AvisoError'
import { sumarDias } from '../../../lib/fechasEnZona'
import { formatoPrecio } from '../../../lib/formatoPrecio'
import { useCuentaRegresiva } from '../auth/useCuentaRegresiva'
import { useDisponibilidad, useReservarTurno } from '../consultas'
import { interpretarErrorReserva, MENSAJE_HORARIO_OCUPADO } from './erroresReserva'
import { MensajeErrorBarberia } from './ErrorBarberia'
import {
  agruparPorMomento,
  etiquetaDia,
  horaEnZona,
  hoyEnZona,
  textoDia,
  textoDiaYHora,
  zonaDe,
} from './fechas'
import { numeroDePaso, TOTAL_PASOS } from './pasos'

/** El backend acepta hasta 14 días por pedido. */
const MAX_DIAS_POR_PEDIDO = 14

type PasoCuandoProps = {
  slug: string
  barberia: BarberiaPublicaResponse
  servicio: ServicioPublicoResponse
  /** "YYYY-MM-DD" de la query. */
  dia: string | null
  /** "HH:mm" de la query (hora de la barbería). */
  hora: string | null
  actualizar: (cambios: Record<string, string | null>, opciones?: { push?: boolean }) => void
}

/** Paso 2 de 2 "¿Cuándo?" (diseño C3): días, horarios libres y confirmar. En compu, el resumen va al costado. */
export function PasoCuando({ slug, barberia, servicio, dia, hora, actualizar }: PasoCuandoProps) {
  const zona = zonaDe(barberia)
  // "Hoy" en la zona de la barbería, fijo mientras la pantalla está abierta (la clave de la consulta no cambia sola).
  const [desde] = useState(() => hoyEnZona(zona))
  const cantidadDias = Math.min(MAX_DIAS_POR_PEDIDO, Math.max(1, barberia.reservaMaxDias))
  const hasta = sumarDias(desde, cantidadDias - 1)
  const disponibilidad = useDisponibilidad(slug, servicio.id, desde, hasta)

  const dias = disponibilidad.data?.dias ?? []
  const conLugar = (fecha: string | null) => dias.some((d) => d.fecha === fecha && d.horarios.length > 0)
  const diaElegido = conLugar(dia) ? dia : (dias.find((d) => d.horarios.length > 0)?.fecha ?? null)
  const horariosDelDia = dias.find((d) => d.fecha === diaElegido)?.horarios ?? []
  const inicioElegido = hora ? horariosDelDia.find((h) => horaEnZona(h, zona) === hora) : undefined

  const { toast } = useToast()
  const avisado = useRef<string | null>(null)

  // Sin día elegido (o uno sin lugar): el primero con lugar. Si la hora de la URL ya no está libre, se borra y se avisa.
  useEffect(() => {
    if (!disponibilidad.isSuccess || disponibilidad.isFetching) return
    if (diaElegido !== dia) {
      actualizar({ dia: diaElegido, hora: null })
      return
    }
    if (hora && !inicioElegido) {
      actualizar({ hora: null })
      const clave = `${dia}-${hora}`
      if (avisado.current !== clave) {
        avisado.current = clave
        toast({ tipo: 'error', mensaje: MENSAJE_HORARIO_OCUPADO })
      }
    }
  }, [
    disponibilidad.isSuccess,
    disponibilidad.isFetching,
    diaElegido,
    dia,
    hora,
    inicioElegido,
    actualizar,
    toast,
  ])

  return (
    <>
      <Steps current={numeroDePaso('cuando')} total={TOTAL_PASOS} />
      <h2 className="mt-5 mb-3 font-titulo text-titulo leading-tight lg:mb-6 lg:text-titulo-grande">
        ¿Cuándo?
      </h2>
      <div className="mb-5 flex flex-wrap items-center gap-3 lg:hidden">
        <Chip>
          {servicio.nombre} · {servicio.duracionMin} min
        </Chip>
        <CambiarServicio slug={slug} />
      </div>

      <div className="flex flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8">
        <div>
          {disponibilidad.isPending ? (
            <div className="flex justify-center py-10">
              <Spinner label="Buscando horarios" />
            </div>
          ) : disponibilidad.isError ? (
            <MensajeErrorBarberia
              error={disponibilidad.error}
              onReintentar={() => void disponibilidad.refetch()}
            />
          ) : diaElegido === null ? (
            <EmptyState
              icon={<CalendarX {...ICON_PROPS} />}
              title={`No hay horarios libres en los próximos ${cantidadDias} días`}
              text="Probá con otro servicio o volvé más tarde."
            />
          ) : (
            <>
              <TiraDeDias
                dias={dias.map((d) => ({ fecha: d.fecha, conLugar: d.horarios.length > 0 }))}
                elegido={diaElegido}
                onElegir={(fecha) => actualizar({ dia: fecha, hora: null })}
              />
              <div className="mt-6 mb-8 flex flex-col gap-5">
                {agruparPorMomento(horariosDelDia, zona).map((grupo) => (
                  <section key={grupo.momento} aria-label={grupo.titulo}>
                    <Label as="h3" className="mb-2">
                      {grupo.titulo}
                    </Label>
                    <div className="flex flex-wrap gap-2 lg:grid lg:grid-cols-6">
                      {grupo.horarios.map((h) => (
                        <SelectableChip
                          key={h.instante}
                          selected={h.instante === inicioElegido}
                          onClick={() => actualizar({ dia: diaElegido, hora: h.hora })}
                          className="lg:min-h-11 lg:justify-center lg:text-[15px]"
                        >
                          {h.hora}
                        </SelectableChip>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </>
          )}
        </div>

        <PieConfirmar
          slug={slug}
          barberia={barberia.nombre}
          zona={zona}
          servicio={servicio}
          inicio={inicioElegido}
          alHorarioOcupado={() => {
            actualizar({ hora: null })
            void disponibilidad.refetch()
          }}
        />
      </div>
    </>
  )
}

type TiraDeDiasProps = {
  dias: { fecha: string; conLugar: boolean }[]
  elegido: string
  onElegir: (fecha: string) => void
}

function TiraDeDias({ dias, elegido, onElegir }: TiraDeDiasProps) {
  const chipElegido = useRef<HTMLButtonElement>(null)

  // Al cargar o al cambiar de día (también desde la URL), el día elegido queda a la vista en la tira.
  useEffect(() => {
    chipElegido.current?.scrollIntoView?.({ block: 'nearest', inline: 'center' })
  }, [elegido])

  return (
    <div
      role="group"
      aria-label="Días"
      className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:grid lg:grid-cols-7 lg:overflow-visible lg:px-0 lg:pb-0"
    >
      {dias.map(({ fecha, conLugar }) => {
        const { corto, numero } = etiquetaDia(fecha)
        return (
          <SelectableChip
            key={fecha}
            ref={fecha === elegido ? chipElegido : undefined}
            selected={fecha === elegido}
            disabled={!conLugar}
            aria-label={textoDia(fecha) + (conLugar ? '' : ', sin horarios')}
            onClick={() => onElegir(fecha)}
            className="min-w-14 shrink-0 flex-col justify-center gap-1 py-2 lg:rounded-swatch lg:py-3"
          >
            <span className="text-[11px] font-semibold uppercase">{corto}</span>
            <span className="text-base">{numero}</span>
          </SelectableChip>
        )
      })}
    </div>
  )
}

function CambiarServicio({ slug, className }: { slug: string; className?: string }) {
  return (
    <Link
      to={`/${slug}/reservar`}
      className={cx('text-detalle font-semibold text-texto underline underline-offset-2', className)}
    >
      Cambiar servicio
    </Link>
  )
}

type PieConfirmarProps = {
  slug: string
  /** Nombre de la barbería (se ve solo en compu). */
  barberia: string
  zona: string
  servicio: ServicioPublicoResponse
  inicio: string | undefined
  alHorarioOcupado: () => void
}

/**
 * Lo elegido, el precio y "Confirmar turno". Pide la sesión recién acá. En el celular es un pie fijo y, desde lg, la
 * tarjeta "Tu turno" al costado: es uno solo que se reacomoda con clases, porque tiene estado (aviso y espera).
 */
function PieConfirmar({ slug, barberia, zona, servicio, inicio, alHorarioOcupado }: PieConfirmarProps) {
  const exigirCliente = useIrAIngresar()
  const reservar = useReservarTurno(slug)
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()
  const espera = useCuentaRegresiva()
  const [aviso, setAviso] = useState<ReactNode>(null)

  function confirmar() {
    if (!inicio) return
    if (!exigirCliente()) return
    setAviso(null)
    reservar.mutate(
      { servicioId: servicio.id, inicio },
      {
        onSuccess: (turno) => navigate(`/${slug}/turno/${turno.id}`, { state: { turno }, replace: true }),
        onError: (error) => {
          const resultado = interpretarErrorReserva(error)
          switch (resultado.tipo) {
            case 'horario-ocupado':
              alHorarioOcupado()
              toast({ tipo: 'error', mensaje: resultado.mensaje })
              return
            case 'perfil-incompleto':
              void navigate(rutaCompletarPerfil(location.pathname + location.search))
              return
            case 'tope':
              setAviso(
                <>
                  {resultado.mensaje}.{' '}
                  <Link to="/mis-turnos" className="underline underline-offset-2">
                    Ver mis turnos
                  </Link>
                </>,
              )
              return
            case 'demasiados-intentos':
              if (esApiError(error)) espera.desdeError(error)
              setAviso(resultado.mensaje)
              return
            default:
              setAviso(resultado.mensaje)
          }
        },
      },
    )
  }

  return (
    <div
      className={cx(
        'sticky bottom-0 -mx-5 mt-auto -mb-[max(24px,env(safe-area-inset-bottom))] border-t border-borde bg-superficie-solida px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]',
        'lg:top-6 lg:bottom-auto lg:m-0 lg:rounded-tarjeta lg:border lg:p-6',
      )}
    >
      <Label as="h3" className="hidden lg:mb-3 lg:block">
        Tu turno
      </Label>
      <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] lg:mb-5">
        <p className="font-semibold lg:col-span-2 lg:font-titulo lg:text-[22px] lg:leading-tight lg:font-bold">
          {inicio ? textoDiaYHora(inicio, zona) : 'Elegí un horario'}
        </p>
        <p className="col-span-2 mt-1 hidden text-[15px] text-apagado lg:block">{barberia}</p>
        <div className="col-start-1 min-w-0 lg:mt-4 lg:border-y lg:border-borde lg:py-3.5">
          <p className="truncate text-detalle text-apagado lg:text-base lg:font-semibold lg:whitespace-normal lg:text-texto">
            {servicio.nombre}
            <span className="hidden lg:inline"> · {servicio.duracionMin} min</span>
          </p>
          <CambiarServicio slug={slug} className="hidden lg:inline-block" />
        </div>
        <p className="col-start-2 row-span-2 row-start-1 self-end pl-3 font-semibold text-texto lg:row-span-1 lg:row-start-3 lg:mt-4 lg:flex lg:items-center lg:self-stretch lg:border-y lg:border-borde lg:text-lg lg:font-bold">
          {formatoPrecio(servicio.precio)}
        </p>
      </div>
      {aviso && (
        <div className="mb-3">
          <AvisoError>{aviso}</AvisoError>
        </div>
      )}
      <Button fullWidth disabled={!inicio || espera.activa} loading={reservar.isPending} onClick={confirmar}>
        {espera.activa ? `Probá de nuevo en ${espera.texto}` : 'Confirmar turno'}
      </Button>
    </div>
  )
}
