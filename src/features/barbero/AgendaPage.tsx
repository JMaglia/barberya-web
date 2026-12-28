import { CalendarOff } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { BarberiaResponse, DiaAgenda, FranjaHoraria, TurnoAgendaResponse } from '../../api/types'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import {
  buttonClassName,
  Caption,
  Card,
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
import { partesEnZona } from '../../lib/fechasEnZona'
import { formatoPrecio } from '../../lib/formatoPrecio'
import {
  contarCancelados,
  diaAlCambiarMes,
  diasDelMes,
  esFecha,
  HUECO_MINIMO_MIN,
  huecosDelDia,
  mesDe,
  minutoEnDia,
  resumenTurnos,
  semanaDe,
  textoBloqueoEnDia,
  textoCantidad,
  textoDia,
  textoDiaRelativo,
  textoDuracion,
  textoMesAgenda,
  textoSemana,
  aHora,
  aMinutos,
} from './agenda'
import { useAgenda, useBarberia, useHorarios } from './consultas'
import { DetalleTurno } from './DetalleTurno'
import { sumarMeses } from './estadisticas'
import { FilaTurno } from './FilaTurno'
import {
  IconoAgenda,
  IconoChevronDerecha,
  IconoChevronIzquierda,
  IconoMas,
  IconoNuevoTurno,
  IconoTijeras,
} from './iconos'
import { PantallaPanel } from './PantallaPanel'
import { TiraMes } from './TiraMes'

/**
 * Agenda (diseño B2): el día (por defecto hoy, en la zona de la barbería) o la semana, con turnos, huecos libres y
 * bloqueos. Lo elegido va en la URL (`dia`, `vista=semana`, `cancelados=1`, `turno` para el detalle B3).
 */
export function AgendaPage() {
  const barberia = useBarberia()
  // Mis horarios solo sirven para los huecos: si no llegan, la agenda se muestra igual.
  const horarios = useHorarios()

  return (
    <PantallaPanel titulo="Agenda" ancho="ancho">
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

/** Lo elegido en la agenda, que vive en la URL, y cómo cambiarlo. */
function useParametrosAgenda(zona: string) {
  const [params, setParams] = useSearchParams()
  const hoy = partesEnZona(new Date(), zona).fecha
  const parametroDia = params.get('dia')
  const dia = esFecha(parametroDia) ? parametroDia : hoy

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

  return {
    hoy,
    dia,
    enSemana: params.get('vista') === 'semana',
    cancelados: params.get('cancelados') === '1',
    turnoId: Number(params.get('turno')) || null,
    cambiar,
    irA: (fecha: string) => cambiar({ dia: fecha === hoy ? null : fecha, turno: null }),
  }
}

const botonMes =
  'inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-borde-fuerte bg-superficie ' +
  'text-texto transition hover:bg-neutro-bg focus-visible:outline-2 focus-visible:outline-texto'

type NavegacionMesProps = {
  /** "Diciembre" o "Enero 2027". */
  mes: string
  onAnterior: () => void
  onSiguiente: () => void
}

/** Mes anterior, qué mes se ve y mes siguiente: arriba de la tira de días. */
function NavegacionMes({ mes, onAnterior, onSiguiente }: NavegacionMesProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      <button type="button" aria-label="Mes anterior" onClick={onAnterior} className={botonMes}>
        <IconoChevronIzquierda />
      </button>
      <p aria-live="polite" className="text-center text-[15px] font-semibold">
        {mes}
      </p>
      <button type="button" aria-label="Mes siguiente" onClick={onSiguiente} className={botonMes}>
        <IconoChevronDerecha />
      </button>
    </div>
  )
}

function ContenidoAgenda({ barberia, franjas }: { barberia: BarberiaResponse; franjas: FranjaHoraria[] }) {
  const zona = barberia.zonaHoraria
  const { hoy, dia, enSemana, cancelados, turnoId, cambiar, irA } = useParametrosAgenda(zona)

  // Siempre se pide la semana entera: pasar de día a semana (o a otro día de la misma semana) no vuelve a pedir.
  const semana = semanaDe(dia)
  // El mes de la tira es el del día elegido: cambiar de mes es elegir un día de ese mes.
  const mes = mesDe(dia)
  const pasarDeMes = (meses: number) => irA(diaAlCambiarMes(sumarMeses(mes, meses), hoy))
  // Lo que se ve (el día o la semana) no es lo de hoy: aparece "Hoy" para volver.
  const lejosDeHoy = enSemana ? !semana.dias.includes(hoy) : dia !== hoy
  const agenda = useAgenda(semana.desde, semana.hasta, cancelados)
  const diaAgenda = agenda.data?.dias.find((d) => d.fecha === dia)
  const turnoAbierto =
    turnoId === null
      ? undefined
      : agenda.data?.dias.flatMap((d) => d.turnos).find((turno) => turno.id === turnoId)

  // El turno de la URL ya no está en lo cargado (ej. se canceló sin ver cancelados): se cierra el detalle.
  const turnoPerdido = turnoId !== null && agenda.isSuccess && !agenda.isFetching && !turnoAbierto
  useEffect(() => {
    if (turnoPerdido) cambiar({ turno: null }, true)
    // `cambiar` usa la forma funcional de setParams: no depende de nada que cambie.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnoPerdido])

  const resumen = diaAgenda && resumenTurnos(diaAgenda.turnos)
  // Al volver de cargar un turno, la caché vieja puede tener el día vacío mientras relee: en ese caso se espera a
  // la respuesta en lugar de mostrar el vacío. Lo que ya tiene turnos se sigue viendo mientras tanto.
  const vacio = enSemana
    ? (agenda.data?.dias.every((d) => d.turnos.length === 0) ?? true)
    : (diaAgenda?.turnos.length ?? 0) === 0
  const releyendoVacio = agenda.isSuccess && agenda.isFetching && vacio
  // Con "Ver cancelados" y ninguno en lo que se ve, se avisa: si no, parece que el switch no hizo nada.
  const diasVistos = enSemana ? agenda.data?.dias : diaAgenda && [diaAgenda]
  const sinCancelados =
    cancelados &&
    agenda.isSuccess &&
    !releyendoVacio &&
    !diasVistos?.some((d) => contarCancelados(d.turnos) > 0)

  return (
    <>
      <NavegacionMes
        mes={textoMesAgenda(mes, hoy)}
        onAnterior={() => pasarDeMes(-1)}
        onSiguiente={() => pasarDeMes(1)}
      />
      <TiraMes dias={diasDelMes(mes)} elegido={dia} hoy={hoy} onElegir={irA} />
      {/* Con "Hoy", los espacios se achican apenas para que en 390px siga entrando todo en un renglón. */}
      <div className={cx('flex flex-wrap items-center justify-between', lejosDeHoy ? 'gap-1.5' : 'gap-2')}>
        <div role="group" aria-label="Vista" className={cx('flex', lejosDeHoy ? 'gap-1.5' : 'gap-2')}>
          <SelectableChip selected={!enSemana} onClick={() => cambiar({ vista: null, turno: null })}>
            Día
          </SelectableChip>
          <SelectableChip selected={enSemana} onClick={() => cambiar({ vista: 'semana', turno: null })}>
            Semana
          </SelectableChip>
          {lejosDeHoy && (
            <button
              type="button"
              onClick={() => irA(hoy)}
              className={cx(
                'inline-flex min-h-9 items-center rounded-full bg-neutro-bg px-2.5 text-[13px] leading-none font-semibold',
                'text-texto transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
              )}
            >
              Hoy
            </button>
          )}
        </div>
        <Switch
          label="Ver cancelados"
          className={cx(lejosDeHoy && 'gap-2!')}
          checked={cancelados}
          onCheckedChange={(ver) => cambiar({ cancelados: ver ? '1' : null }, true)}
        />
      </div>
      <div className="flex items-baseline gap-2">
        <h2 className="text-base font-bold" aria-live="polite">
          {enSemana ? textoSemana(semana.desde, semana.hasta) : textoDiaRelativo(dia, hoy)}
        </h2>
        {!enSemana && resumen && !releyendoVacio && (
          <Caption>
            {textoCantidad(resumen.cantidad)}
            {resumen.cantidad > 0 && ` · ${formatoPrecio(resumen.total)}`}
          </Caption>
        )}
      </div>

      {sinCancelados && <Caption>No hubo turnos cancelados {enSemana ? 'esta semana' : 'este día'}</Caption>}

      {agenda.isPending || releyendoVacio ? (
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

      <div className="grid grid-cols-2 gap-2">
        <Link to="/panel/agenda/sin-turno" className={buttonClassName('secondary', true, 'min-h-14! px-3!')}>
          <IconoTijeras className="shrink-0" />
          Llegó sin turno
        </Link>
        <Link
          to={`/panel/agenda/nuevo?dia=${dia}`}
          className={buttonClassName('primary', true, 'min-h-14! px-3! text-[15px]!')}
        >
          <IconoNuevoTurno className="shrink-0" />
          Nuevo turno
        </Link>
      </div>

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
  const ahora = new Date()
  const huecos = huecosDelDia({
    fecha: dia.fecha,
    zona,
    franjas,
    turnos: dia.turnos,
    bloqueos: dia.bloqueos,
    pausaEntreTurnosMin,
    ahora,
  }).filter((h) => aMinutos(h.fin) - aMinutos(h.inicio) >= HUECO_MINIMO_MIN)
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
        icon={<IconoAgenda />}
        title="No hay turnos este día"
        text="Ni horarios libres: revisá Mis horarios si atendés este día."
      />
    )
  }

  return (
    <ul className="flex flex-col gap-2" aria-label="Turnos del día">
      {items.map((item) => {
        if (item.tipo === 'turno') {
          return (
            <li key={`t${item.turno.id}`}>
              <FilaTurno turno={item.turno} zona={zona} ahora={ahora} onAbrir={() => onAbrir(item.turno)} />
            </li>
          )
        }
        if (item.tipo === 'hueco') {
          return (
            <li key={`h${item.inicio}`}>
              <FilaHueco fecha={dia.fecha} inicio={item.inicio} fin={item.fin} />
            </li>
          )
        }
        return (
          <li key={`b${item.id}`} className="flex items-center gap-2">
            {/* Un bloqueo de todo el día (o que viene de antes) no tiene una hora de inicio para mostrar. */}
            <span className="w-10 shrink-0 font-titulo text-sm font-semibold text-apagado">
              {item.minuto > 0 && aHora(item.minuto)}
            </span>
            <span className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-tarjeta bg-neutro-bg px-3.5 py-2 text-detalle">
              <CalendarOff {...ICON_PROPS} size={18} aria-hidden className="shrink-0" />
              <span>
                <span className="font-semibold text-texto">Bloqueado</span> · {item.texto}
                {item.motivo && ` · ${item.motivo}`}
              </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** Horario libre: lleva a Cargar turno con el día y la hora ya puestos. */
function FilaHueco({ fecha, inicio, fin }: { fecha: string; inicio: string; fin: string }) {
  const duracion = textoDuracion(aMinutos(fin) - aMinutos(inicio))
  return (
    <div className="flex items-center gap-2">
      <span className="w-10 shrink-0 font-titulo text-sm font-semibold text-apagado">{inicio}</span>
      <Link
        to={`/panel/agenda/nuevo?dia=${fecha}&hora=${inicio}`}
        aria-label={`Cargar turno a las ${inicio}, libre ${duracion}`}
        className={cx(
          'flex min-h-12 min-w-0 flex-1 items-center justify-between rounded-tarjeta px-3.5 text-detalle',
          'border-[1.5px] border-dashed border-linea-pendiente transition hover:bg-neutro-bg',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
        )}
      >
        Libre · {duracion}
        <IconoMas className="shrink-0" />
      </Link>
    </div>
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
          // Solo vienen con "Ver cancelados".
          const cancelados = contarCancelados(dia.turnos)
          const textoCancelados = cancelados === 1 ? '1 cancelado' : `${cancelados} cancelados`
          return (
            <li key={dia.fecha}>
              <button
                type="button"
                onClick={() => onElegir(dia.fecha)}
                aria-label={`${nombre}${dia.fecha === hoy ? ' (hoy)' : ''}: ${detalle}${cancelados > 0 ? `, ${textoCancelados}` : ''}${bloqueado ? ', con bloqueos' : ''}`}
                className={claseFila}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={cx('font-medium', dia.fecha === hoy && 'font-bold')}>
                    {nombre}
                    {dia.fecha === hoy && <Label className="ml-2 inline">Hoy</Label>}
                  </span>
                  {cancelados > 0 && <span className="text-detalle">{textoCancelados}</span>}
                  {bloqueado && <span className="text-detalle">Con bloqueos</span>}
                </span>
                <span className="text-right text-detalle">{detalle}</span>
                <IconoChevronDerecha size={16} className="shrink-0 text-apagado" />
              </button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
