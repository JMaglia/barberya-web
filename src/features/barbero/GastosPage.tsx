import { ChevronDown, ChevronRight, Plus, Receipt, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { BarberiaResponse, GastoResponse } from '../../api/types'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { buttonClassName, Card, cx, EmptyState, ICON_PROPS, Label, Spinner } from '../../components/ui'
import { partesEnZona } from '../../lib/fechasEnZona'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { useBarberia, useGastos } from './consultas'
import {
  agruparPorDia,
  leerPeriodo,
  PERIODOS,
  rangoPeriodo,
  RUTA_NUEVO_GASTO,
  totalGastos,
  type Periodo,
} from './gastos'
import { ModalGasto } from './ModalGasto'
import { PantallaPanel } from './PantallaPanel'

/** Mis gastos (diseño D2): total del período, alta, pestañas variables/fijos y la lista agrupada por día. */
export function GastosPage() {
  const barberia = useBarberia()

  return (
    <PantallaPanel titulo="Mis gastos" bajada="Control de gastos de la barbería" volverA="/panel">
      {barberia.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : barberia.isError ? (
        <ErrorDeCarga error={barberia.error} onReintentar={() => void barberia.refetch()} />
      ) : (
        <ContenidoGastos barberia={barberia.data} />
      )}
    </PantallaPanel>
  )
}

function ContenidoGastos({ barberia }: { barberia: BarberiaResponse }) {
  const [params, setParams] = useSearchParams()
  const periodo = leerPeriodo(params.get('periodo'))
  const hoy = partesEnZona(new Date(), barberia.zonaHoraria).fecha
  const { desde, hasta } = rangoPeriodo(periodo, hoy)
  const gastos = useGastos(desde, hasta)
  const [abiertoId, setAbiertoId] = useState<number | null>(null)

  // El total suma también los fijos pagados; la lista de esta pestaña, solo los variables.
  const variables = gastos.data?.filter((gasto) => !gasto.esFijo) ?? []
  // Si el gasto abierto ya no está (se borró o se le cambió la fecha fuera del período), el modal se cierra.
  const abierto = variables.find((gasto) => gasto.id === abiertoId)

  function cambiarPeriodo(nuevo: Periodo) {
    setParams(
      (anteriores) => {
        const nuevos = new URLSearchParams(anteriores)
        if (nuevo === 'hoy') nuevos.delete('periodo')
        else nuevos.set('periodo', nuevo)
        return nuevos
      },
      { replace: true },
    )
  }

  const botonRegistrar = (
    <Link to={RUTA_NUEVO_GASTO} className={buttonClassName('primary', true)}>
      <Plus {...ICON_PROPS} aria-hidden />
      Registrar gasto
    </Link>
  )

  return (
    <>
      <Card className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <Label as="h2">Total de gastos</Label>
          <p className="font-titulo text-titulo leading-tight font-bold" aria-live="polite">
            {gastos.isSuccess ? formatoPrecio(totalGastos(gastos.data)) : '—'}
          </p>
        </div>
        <SelectorPeriodo periodo={periodo} onCambiar={cambiarPeriodo} />
      </Card>

      {botonRegistrar}

      <div role="tablist" aria-label="Tipo de gasto" className="grid grid-cols-2 gap-3">
        <button
          type="button"
          role="tab"
          aria-selected="true"
          className={cx(
            'flex flex-col gap-0.5 rounded-tarjeta border-2 border-oro bg-oro-sel-bg p-4 text-left',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
          )}
        >
          <span className="font-bold text-texto">Gastos variables</span>
          <span className="text-detalle">Insumos, herramientas</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected="false"
          disabled
          className="flex cursor-not-allowed flex-col gap-0.5 rounded-tarjeta border-2 border-dashed border-borde-fuerte bg-superficie p-4 text-left opacity-60"
        >
          <span className="font-bold text-texto">Gastos fijos</span>
          <span className="text-detalle">Próximamente</span>
        </button>
      </div>

      <div role="tabpanel" aria-label="Gastos variables" className="flex flex-col gap-4">
        {gastos.isPending ? (
          <div className="flex justify-center py-10">
            <Spinner size={28} />
          </div>
        ) : gastos.isError ? (
          <ErrorDeCarga error={gastos.error} onReintentar={() => void gastos.refetch()} />
        ) : variables.length === 0 ? (
          <EmptyState
            icon={<Wallet {...ICON_PROPS} aria-hidden />}
            title="Todavía no cargaste gastos"
            text={
              periodo === 'hoy'
                ? 'Registrá lo que gastás en insumos y herramientas para saber cuánto te queda.'
                : 'No hay gastos variables en este período.'
            }
            action={
              <Link to={RUTA_NUEVO_GASTO} className={buttonClassName('secondary')}>
                Registrar un gasto
              </Link>
            }
          />
        ) : (
          agruparPorDia(variables, hoy).map((grupo) => (
            <section key={grupo.fecha} aria-label={grupo.titulo} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3 px-1">
                <Label as="h3">{grupo.titulo}</Label>
                <span className="text-detalle">{formatoPrecio(grupo.total)}</span>
              </div>
              <Card padding="none">
                <ul className="divide-y divide-borde">
                  {grupo.gastos.map((gasto) => (
                    <FilaGasto key={gasto.id} gasto={gasto} onAbrir={() => setAbiertoId(gasto.id)} />
                  ))}
                </ul>
              </Card>
            </section>
          ))
        )}
      </div>

      <ModalGasto key={abiertoId ?? 0} gasto={abierto} hoy={hoy} onClose={() => setAbiertoId(null)} />
    </>
  )
}

/** "Hoy ⌄": select nativo con aspecto de chip. */
function SelectorPeriodo({ periodo, onCambiar }: { periodo: Periodo; onCambiar: (p: Periodo) => void }) {
  return (
    <div className="relative shrink-0">
      <select
        aria-label="Período"
        value={periodo}
        onChange={(e) => onCambiar(e.target.value as Periodo)}
        className={cx(
          'min-h-9 cursor-pointer appearance-none rounded-full border border-borde bg-neutro-bg py-1 pr-9 pl-3.5',
          'text-[13px] font-semibold text-texto',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
        )}
      >
        {PERIODOS.map(({ valor, texto }) => (
          <option key={valor} value={valor}>
            {texto}
          </option>
        ))}
      </select>
      <ChevronDown
        {...ICON_PROPS}
        size={16}
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-apagado"
      />
    </div>
  )
}

function FilaGasto({ gasto, onAbrir }: { gasto: GastoResponse; onAbrir: () => void }) {
  const categoria = gasto.categoria?.nombre ?? 'Sin categoría'
  return (
    <li>
      <button
        type="button"
        onClick={onAbrir}
        aria-label={`${gasto.descripcion}, ${categoria}, ${formatoPrecio(gasto.monto)}`}
        className={cx(
          'flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-neutro-bg',
          'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-texto',
        )}
      >
        <span
          aria-hidden
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-neutro-bg text-texto"
        >
          <Receipt {...ICON_PROPS} size={18} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium text-texto">{gasto.descripcion}</span>
          <span className="truncate text-detalle">{categoria}</span>
        </span>
        <span className="font-semibold text-texto">{formatoPrecio(gasto.monto)}</span>
        <ChevronRight {...ICON_PROPS} size={16} aria-hidden className="shrink-0 text-apagado" />
      </button>
    </li>
  )
}
