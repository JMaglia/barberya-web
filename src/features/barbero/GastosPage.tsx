import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { BarberiaResponse } from '../../api/types'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { buttonClassName, Card, EmptyState, Label, Spinner } from '../../components/ui'
import { useEsCompu } from '../../lib/compu'
import { esPlanInsuficiente } from '../../lib/errores'
import { partesEnZona } from '../../lib/fechasEnZona'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { AvisoPlanPro } from './AvisoPlanPro'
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
import { FilaGasto } from './FilaGasto'
import { GastosCompu } from './GastosCompu'
import { IconoGastos, IconoMasCirculo } from './iconos'
import { ModalGasto } from './ModalGasto'
import { PantallaPanel } from './PantallaPanel'
import { PestanaGastosFijos } from './PestanaGastosFijos'
import { PestanaTarjeta } from './PestanaTarjeta'
import { SelectorPastilla } from './SelectorPastilla'

type Tipo = 'variables' | 'fijos'

/**
 * Mis gastos (diseño D2): total del período, alta, pestañas variables/fijos y la lista agrupada por día. En compu, las
 * dos listas lado a lado (GastosCompu).
 */
export function GastosPage() {
  const barberia = useBarberia()

  return (
    <PantallaPanel
      titulo="Mis gastos"
      bajada="Control de gastos de la barbería"
      volverA="/panel"
      ancho="ancho"
    >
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
  const enCompu = useEsCompu()
  const [params, setParams] = useSearchParams()
  const periodo = leerPeriodo(params.get('periodo'))
  const tipo: Tipo = params.get('tipo') === 'fijos' ? 'fijos' : 'variables'
  const hoy = partesEnZona(new Date(), barberia.zonaHoraria).fecha
  const { desde, hasta } = rangoPeriodo(periodo, hoy)
  const gastos = useGastos(desde, hasta)
  const [abiertoId, setAbiertoId] = useState<number | null>(null)

  // El total suma también los fijos pagados; la lista de esta pestaña, solo los variables.
  const variables = gastos.data?.filter((gasto) => !gasto.esFijo) ?? []
  // Si el gasto abierto ya no está (se borró o se le cambió la fecha fuera del período), el modal se cierra.
  const abierto = variables.find((gasto) => gasto.id === abiertoId)

  /** Cambia (o borra, con null) un parámetro de la URL sin sumar una entrada al historial. */
  function cambiarParametro(clave: string, valor: string | null) {
    setParams(
      (anteriores) => {
        const nuevos = new URLSearchParams(anteriores)
        if (valor === null) nuevos.delete(clave)
        else nuevos.set(clave, valor)
        return nuevos
      },
      { replace: true },
    )
  }

  const cambiarPeriodo = (nuevo: Periodo) => cambiarParametro('periodo', nuevo === 'hoy' ? null : nuevo)
  const cambiarTipo = (nuevo: Tipo) => cambiarParametro('tipo', nuevo === 'fijos' ? 'fijos' : null)

  // Los fijos son de la misma función del plan: el aviso reemplaza las dos pestañas.
  if (esPlanInsuficiente(gastos.error)) return <AvisoPlanPro />

  const botonRegistrar = (
    <Link to={RUTA_NUEVO_GASTO} className={buttonClassName('primary', true)}>
      <IconoMasCirculo className="shrink-0" />
      Registrar gasto
    </Link>
  )
  const total = gastos.isSuccess ? totalGastos(gastos.data) : 0

  return (
    <>
      {enCompu ? (
        <GastosCompu
          gastos={gastos}
          periodo={periodo}
          hoy={hoy}
          onCambiarPeriodo={cambiarPeriodo}
          onAbrir={setAbiertoId}
        />
      ) : (
        <>
          <Card padding="none" className="flex items-start justify-between gap-3 p-[18px]">
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label as="h2">Total de gastos</Label>
              <p
                className="font-titulo text-[34px] leading-tight font-bold tracking-tight"
                aria-live="polite"
              >
                {gastos.isSuccess ? formatoPrecio(total) : '—'}
              </p>
            </div>
            <SelectorPastilla
              label="Período"
              valor={periodo}
              opciones={PERIODOS.map(({ valor, texto }) => ({ valor, texto }))}
              onCambiar={(valor) => cambiarPeriodo(valor as Periodo)}
            />
          </Card>

          {botonRegistrar}

          <div role="tablist" aria-label="Tipo de gasto" className="grid grid-cols-2 gap-3">
            <PestanaTarjeta
              seleccionada={tipo === 'variables'}
              titulo="Gastos variables"
              bajada="Insumos, herramientas"
              onElegir={() => cambiarTipo('variables')}
            />
            <PestanaTarjeta
              seleccionada={tipo === 'fijos'}
              titulo="Gastos fijos"
              bajada="Alquiler, luz, internet"
              onElegir={() => cambiarTipo('fijos')}
            />
          </div>

          {tipo === 'fijos' ? (
            <div role="tabpanel" aria-label="Gastos fijos" className="flex flex-col gap-4">
              <PestanaGastosFijos />
            </div>
          ) : (
            <div role="tabpanel" aria-label="Gastos variables" className="flex flex-col gap-4">
              {gastos.isPending ? (
                <div className="flex justify-center py-10">
                  <Spinner size={28} />
                </div>
              ) : gastos.isError ? (
                <ErrorDeCarga error={gastos.error} onReintentar={() => void gastos.refetch()} />
              ) : variables.length === 0 ? (
                <EmptyState
                  icon={<IconoGastos />}
                  // Si el total tiene plata (fijos pagados), "todavía no cargaste" no es cierto.
                  title={total > 0 ? 'No hay gastos variables en este período' : 'Todavía no cargaste gastos'}
                  text={
                    total > 0
                      ? 'Los gastos fijos pagados suman en el total: los ves en la pestaña Gastos fijos.'
                      : periodo === 'hoy'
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
                      <span className="text-[13px] font-semibold text-texto">
                        {formatoPrecio(grupo.total)}
                      </span>
                    </div>
                    <Card padding="none" className="overflow-hidden">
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
          )}
        </>
      )}

      {/* Afuera de las dos versiones: si cambia el ancho de la ventana, no se pierde lo que se está editando. */}
      {(enCompu || tipo === 'variables') && (
        <ModalGasto key={abiertoId ?? 0} gasto={abierto} hoy={hoy} onClose={() => setAbiertoId(null)} />
      )}
    </>
  )
}
