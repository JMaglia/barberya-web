import { CalendarDays, CalendarOff, CalendarPlus, ChevronLeft, ChevronRight, UserPlus } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { BarberiaResponse, DiaAgenda, FranjaHoraria, TurnoAgendaResponse } from '../../api/types'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import {
  Button,
  buttonClassName,
  Caption,
  Card,
  Chip,
  cx,
  EmptyState,
  ICON_PROPS,
  Label,
  Modal,
  SelectableChip,
  Spinner,
  Switch,
} from '../../components/ui'
import { claseFila } from '../../lib/estilos'
import { partesEnZona, sumarDias } from '../../lib/fechasEnZona'
import { formatoPrecio } from '../../lib/formatoPrecio'
import {
  estadoDe,
  esFecha,
  huecosDelDia,
  minutoEnDia,
  resumenTurnos,
  semanaDe,
  textoBloqueoEnDia,
  textoCantidad,
  textoDia,
  textoDiaRelativo,
  textoSemana,
  aMinutos,
} from './agenda'
import { useAgenda, useBarberia, useHorarios } from './consultas'
import { DetalleTurno } from './DetalleTurno'
import { PantallaPanel } from './PantallaPanel'

/**
 * Agenda (diseño B2): el día (por defecto hoy, en la zona de la barbería) o la semana, con turnos, huecos libres y
 * bloqueos. Lo elegido va en la URL (`dia`, `vista=semana`, `cancelados=1`, `turno` para el detalle B3).
 */
export function AgendaPage() {
  const barberia = useBarberia()
  // Mis horarios solo sirven para los huecos: si no llegan, la agenda se muestra igual.
  const horarios = useHorarios()

  return (
    <PantallaPanel titulo="Agenda">
      {barberia.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : barberia.isError ? (
        <ErrorDeCarga error={barberia.error} onReintentar={() => void barberia.refetch()} />
      ) : (
        <ContenidoAgenda barberia={barberia.data} franjas={horarios.data ?? []} />
      )}
    </PantallaPanel>
  )
}

type Cambios = Record<string, string | null>

function ContenidoAgenda({ barberia, franjas }: { barberia: BarberiaResponse; franjas: FranjaHoraria[] }) {
  const zona = barberia.zonaHoraria
  const [params, setParams] = useSearchParams()
  const hoy = partesEnZona(new Date(), zona).fecha
  const parametroDia = params.get('dia')
  const dia = esFecha(parametroDia) ? parametroDia : hoy
  const enSemana = params.get('vista') === 'semana'
  const cancelados = params.get('cancelados') === '1'
  const turnoId = Number(params.get('turno')) || null

  // Siempre se pide la semana entera: pasar de día a semana (o a otro día de la misma semana) no vuelve a pedir.
  const semana = semanaDe(dia)
  const agenda = useAgenda(semana.desde, semana.hasta, cancelados)
  const diaAgenda = agenda.data?.dias.find((d) => d.fecha === dia)
  const turnoAbierto =
    turnoId === null
      ? undefined
      : agenda.data?.dias.flatMap((d) => d.turnos).find((turno) => turno.id === turnoId)

  /** Cambia parámetros de la URL; `null` los saca. Con `reemplazar`, no suma una entrada al historial. */
  function cambiar(cambios: Cambios, reemplazar = false) {
    setParams(
      (anteriores) => {
        const nuevos = new URLSearchParams(anteriores)
        for (const [clave, valor] of Object.entries(cambios)) {
          if (valor === null) nuevos.delete(clave)
          else nuevos.set(clave, valor)
        }
        return nuevos
      },
      { replace: reemplazar },
    )
  }

  // El turno de la URL ya no está en lo cargado (ej. se canceló sin ver cancelados): se cierra el detalle.
  const turnoPerdido = turnoId !== null && agenda.isSuccess && !agenda.isFetching && !turnoAbierto
  useEffect(() => {
    if (turnoPerdido) cambiar({ turno: null }, true)
    // `cambiar` usa la forma funcional de setParams: no depende de nada que cambie.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnoPerdido])

  const paso = enSemana ? 7 : 1
  const irA = (fecha: string) => cambiar({ dia: fecha === hoy ? null : fecha, turno: null })

  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            aria-label={enSemana ? 'Semana anterior' : 'Día anterior'}
            onClick={() => irA(sumarDias(dia, -paso))}
            className="size-11 shrink-0 px-0"
          >
            <ChevronLeft {...ICON_PROPS} aria-hidden />
          </Button>
          <h2 className="min-w-0 flex-1 text-center font-titulo text-xl font-bold" aria-live="polite">
            {enSemana ? textoSemana(semana.desde, semana.hasta) : textoDiaRelativo(dia, hoy)}
          </h2>
          <Button
            variant="secondary"
            aria-label={enSemana ? 'Semana siguiente' : 'Día siguiente'}
            onClick={() => irA(sumarDias(dia, paso))}
            className="size-11 shrink-0 px-0"
          >
            <ChevronRight {...ICON_PROPS} aria-hidden />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Vista" className="flex gap-2">
            <SelectableChip selected={!enSemana} onClick={() => cambiar({ vista: null, turno: null })}>
              Día
            </SelectableChip>
            <SelectableChip selected={enSemana} onClick={() => cambiar({ vista: 'semana', turno: null })}>
              Semana
            </SelectableChip>
          </div>
          {dia !== hoy && (
            <Button variant="ghost" className="min-h-9 px-3 text-[13px]" onClick={() => irA(hoy)}>
              Hoy
            </Button>
          )}
          <div className="ml-auto">
            <Switch
              label="Ver cancelados"
              checked={cancelados}
              onCheckedChange={(ver) => cambiar({ cancelados: ver ? '1' : null }, true)}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Link to={`/panel/agenda/nuevo?dia=${dia}`} className={buttonClassName('primary', true, 'px-4')}>
            <CalendarPlus {...ICON_PROPS} aria-hidden />
            Cargar turno
          </Link>
          <Link
            to="/panel/agenda/sin-turno"
            className={buttonClassName('secondary', true, 'min-h-[54px] px-4')}
          >
            <UserPlus {...ICON_PROPS} aria-hidden />
            Llegó sin turno
          </Link>
        </div>
      </div>

      {agenda.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : agenda.isError ? (
        <ErrorDeCarga error={agenda.error} onReintentar={() => void agenda.refetch()} />
      ) : enSemana ? (
        <VistaSemana
          dias={agenda.data.dias}
          hoy={hoy}
          onElegir={(fecha) => cambiar({ dia: fecha === hoy ? null : fecha, vista: null })}
        />
      ) : (
        <VistaDia
          dia={diaAgenda ?? { fecha: dia, turnos: [], bloqueos: [] }}
          zona={zona}
          franjas={franjas}
          pausaEntreTurnosMin={barberia.pausaEntreTurnosMin}
          onAbrir={(turno) => cambiar({ turno: String(turno.id) })}
        />
      )}

      <Modal open={turnoAbierto !== undefined} onClose={() => cambiar({ turno: null }, true)} title="Turno">
        {turnoAbierto && (
          <DetalleTurno
            turno={turnoAbierto}
            zona={zona}
            nombreBarberia={barberia.nombre}
            onCerrar={() => cambiar({ turno: null }, true)}
          />
        )}
      </Modal>
    </>
  )
}

type Item =
  | { tipo: 'turno'; minuto: number; turno: TurnoAgendaResponse }
  | { tipo: 'hueco'; minuto: number; inicio: string; fin: string }
  | { tipo: 'bloqueo'; minuto: number; id: number; texto: string; motivo: string | null }

type VistaDiaProps = {
  dia: DiaAgenda
  zona: string
  franjas: FranjaHoraria[]
  pausaEntreTurnosMin: number
  onAbrir: (turno: TurnoAgendaResponse) => void
}

/** Turnos, huecos libres y bloqueos del día, en orden de hora. */
function VistaDia({ dia, zona, franjas, pausaEntreTurnosMin, onAbrir }: VistaDiaProps) {
  const huecos = huecosDelDia({
    fecha: dia.fecha,
    zona,
    franjas,
    turnos: dia.turnos,
    bloqueos: dia.bloqueos,
    pausaEntreTurnosMin,
    ahora: new Date(),
  })
  const items: Item[] = [
    ...dia.turnos.map((turno): Item => ({
      tipo: 'turno',
      minuto: minutoEnDia(turno.inicio, dia.fecha, zona),
      turno,
    })),
    ...huecos.map((h): Item => ({ tipo: 'hueco', minuto: aMinutos(h.inicio), ...h })),
    ...dia.bloqueos.map((b): Item => ({
      tipo: 'bloqueo',
      minuto: minutoEnDia(b.inicio, dia.fecha, zona),
      id: b.id,
      texto: textoBloqueoEnDia(b, dia.fecha, zona),
      motivo: b.motivo,
    })),
  ].sort((a, b) => a.minuto - b.minuto)

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<CalendarDays {...ICON_PROPS} aria-hidden />}
        title="No hay turnos este día"
        text="Ni horarios libres: revisá Mis horarios si atendés este día."
      />
    )
  }

  const { cantidad, total } = resumenTurnos(dia.turnos)

  return (
    <div className="flex flex-col gap-3">
      <Caption>
        {textoCantidad(cantidad)}
        {cantidad > 0 && ` · ${formatoPrecio(total)}`}
      </Caption>
      <ul className="flex flex-col gap-2" aria-label="Turnos del día">
        {items.map((item) => {
          if (item.tipo === 'turno') {
            return (
              <li key={`t${item.turno.id}`}>
                <FilaTurno turno={item.turno} zona={zona} onAbrir={() => onAbrir(item.turno)} />
              </li>
            )
          }
          if (item.tipo === 'hueco') {
            return (
              <li
                key={`h${item.inicio}`}
                className="rounded-tarjeta border border-dashed border-borde px-4 py-3 text-detalle text-apagado"
              >
                Libre · {item.inicio} a {item.fin}
              </li>
            )
          }
          return (
            <li
              key={`b${item.id}`}
              className="flex items-center gap-3 rounded-tarjeta bg-neutro-bg px-4 py-3 text-detalle"
            >
              <CalendarOff {...ICON_PROPS} size={18} aria-hidden className="shrink-0 text-apagado" />
              <span>
                <span className="font-semibold text-texto">Bloqueado</span> · {item.texto}
                {item.motivo && ` · ${item.motivo}`}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function FilaTurno({
  turno,
  zona,
  onAbrir,
}: {
  turno: TurnoAgendaResponse
  zona: string
  onAbrir: () => void
}) {
  const hora = partesEnZona(turno.inicio, zona).hora
  const estado = estadoDe(turno)
  const apagado = turno.estado === 'CANCELADO' || turno.estado === 'AUSENTE'
  const precio = formatoPrecio(turno.precio)
  return (
    <Card
      interactive
      onClick={onAbrir}
      aria-label={`${hora}, ${turno.cliente.nombre}, ${turno.servicio.nombre}, ${precio}, ${estado.texto}`}
      className="flex items-center gap-3"
    >
      <span className={cx('w-12 shrink-0 font-titulo text-lg font-bold', apagado && 'text-apagado')}>
        {hora}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cx('truncate font-semibold', apagado && 'text-apagado line-through')}>
          {turno.cliente.nombre}
        </span>
        <span className="truncate text-detalle">
          {turno.servicio.nombre} · {precio}
        </span>
      </span>
      <Chip variant={estado.variante} className="shrink-0">
        {estado.texto}
      </Chip>
    </Card>
  )
}

/** Los 7 días de la semana con cuántos turnos y cuánto suman; cada uno lleva a su día. */
function VistaSemana({
  dias,
  hoy,
  onElegir,
}: {
  dias: DiaAgenda[]
  hoy: string
  onElegir: (fecha: string) => void
}) {
  return (
    <Card padding="none">
      <ul className="divide-y divide-borde" aria-label="Días de la semana">
        {dias.map((dia) => {
          const { cantidad, total } = resumenTurnos(dia.turnos)
          const nombre = textoDia(dia.fecha)
          const detalle =
            cantidad > 0 ? `${textoCantidad(cantidad)} · ${formatoPrecio(total)}` : textoCantidad(0)
          const bloqueado = dia.bloqueos.length > 0
          return (
            <li key={dia.fecha}>
              <button
                type="button"
                onClick={() => onElegir(dia.fecha)}
                aria-label={`${nombre}${dia.fecha === hoy ? ' (hoy)' : ''}: ${detalle}${bloqueado ? ', con bloqueos' : ''}`}
                className={claseFila}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={cx('font-medium', dia.fecha === hoy && 'font-bold')}>
                    {nombre}
                    {dia.fecha === hoy && <Label className="ml-2 inline">Hoy</Label>}
                  </span>
                  {bloqueado && <span className="text-detalle">Con bloqueos</span>}
                </span>
                <span className="text-right text-detalle">{detalle}</span>
                <ChevronRight {...ICON_PROPS} size={16} aria-hidden className="shrink-0 text-apagado" />
              </button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
