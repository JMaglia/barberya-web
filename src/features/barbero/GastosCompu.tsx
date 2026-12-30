import type { UseQueryResult } from '@tanstack/react-query'
import type { GastoResponse } from '../../api/types'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { Card, Label, Spinner } from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { CATEGORIA_OTRO } from './categoriasGasto'
import { ColumnaFijos } from './ColumnaFijos'
import { ColumnaGastos } from './ColumnaGastos'
import { FilaGastoCompu } from './FilaGastoCompu'
import { PERIODOS, RUTA_NUEVO_GASTO, tituloDia, totalGastos, type Periodo } from './gastos'
import { SelectorPastilla } from './SelectorPastilla'
import { VacioColumna } from './VacioColumna'

type GastosCompuProps = {
  /** Los del período: variables y fijos pagados. */
  gastos: UseQueryResult<GastoResponse[]>
  periodo: Periodo
  hoy: string
  onCambiarPeriodo: (periodo: Periodo) => void
  onAbrir: (id: number) => void
}

/** Mis gastos en compu: el total con su desglose y, debajo, variables y fijos lado a lado. */
export function GastosCompu({ gastos, periodo, hoy, onCambiarPeriodo, onAbrir }: GastosCompuProps) {
  const variables = gastos.data?.filter((gasto) => !gasto.esFijo) ?? []
  const fijosPagados = gastos.data?.filter((gasto) => gasto.esFijo) ?? []
  const monto = (lista: GastoResponse[]) => (gastos.isSuccess ? formatoPrecio(totalGastos(lista)) : '—')

  return (
    <>
      <Card padding="none" className="flex items-start justify-between gap-6 p-[18px]">
        <div className="flex min-w-0 flex-wrap items-end gap-x-10 gap-y-3">
          <div className="flex flex-col gap-1.5">
            <Label as="h2">Total de gastos</Label>
            <p className="font-titulo text-[34px] leading-tight font-bold tracking-tight" aria-live="polite">
              {monto(gastos.data ?? [])}
            </p>
          </div>
          {/* Los mismos colores que "Gastos fijos y variables" de Estadísticas. */}
          <ul
            aria-label="Desglose"
            className="flex flex-wrap gap-x-6 gap-y-1 pb-1.5 text-[15px] text-apagado"
          >
            <li className="flex items-center gap-2">
              <span aria-hidden className="size-2.5 rounded-full bg-barra-apagada" />
              <span>
                Variables <span className="font-semibold text-texto">{monto(variables)}</span>
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden className="size-2.5 rounded-full bg-crema" />
              <span>
                Fijos <span className="font-semibold text-texto">{monto(fijosPagados)}</span>
              </span>
            </li>
          </ul>
        </div>
        <SelectorPastilla
          label="Período"
          valor={periodo}
          opciones={PERIODOS.map(({ valor, texto }) => ({ valor, texto }))}
          onCambiar={(valor) => onCambiarPeriodo(valor as Periodo)}
        />
      </Card>

      <div className="grid grid-cols-2 items-start gap-4">
        <ColumnaGastos
          titulo="Gastos variables"
          bajada="Insumos, herramientas"
          resumen={gastos.data && { total: totalGastos(variables), cantidad: variables.length }}
          boton={{ texto: 'Registrar gasto variable', ruta: RUTA_NUEVO_GASTO }}
        >
          {gastos.isPending ? (
            <div className="flex justify-center py-10">
              <Spinner size={28} />
            </div>
          ) : gastos.isError ? (
            <div className="p-4">
              <ErrorDeCarga error={gastos.error} onReintentar={() => void gastos.refetch()} />
            </div>
          ) : variables.length === 0 ? (
            <VacioColumna
              titulo="No hay gastos variables en este período"
              texto="Registrá lo que gastás en insumos y herramientas para saber cuánto te queda."
              boton={{ texto: 'Registrar un gasto', ruta: RUTA_NUEVO_GASTO }}
            />
          ) : (
            <ul className="divide-y divide-borde">
              {variables.map((gasto) => {
                const categoria = gasto.categoria?.nombre ?? CATEGORIA_OTRO
                return (
                  <li key={gasto.id}>
                    <FilaGastoCompu
                      nombre={gasto.descripcion}
                      categoria={categoria}
                      detalles={[
                        ...(gasto.proveedor ? [gasto.proveedor.nombre] : []),
                        tituloDia(gasto.fecha, hoy),
                      ]}
                      monto={gasto.monto}
                      etiqueta={`${gasto.descripcion}, ${categoria}, ${formatoPrecio(gasto.monto)}`}
                      onAbrir={() => onAbrir(gasto.id)}
                    />
                  </li>
                )
              })}
            </ul>
          )}
        </ColumnaGastos>
        <ColumnaFijos />
      </div>
    </>
  )
}
