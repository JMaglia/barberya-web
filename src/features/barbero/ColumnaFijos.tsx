import { useState } from 'react'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { Button, Chip, cx, Spinner } from '../../components/ui'
import { esPlanInsuficiente } from '../../lib/errores'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { AvisoPlanPro } from './AvisoPlanPro'
import { categoriaDeFijo } from './categoriasGasto'
import { ColumnaGastos } from './ColumnaGastos'
import { useFijosDelMes } from './consultas'
import { FilaGastoCompu } from './FilaGastoCompu'
import { RUTA_NUEVO_GASTO_FIJO, textoMes, textoVencimiento } from './gastosFijos'
import { EstadoFijo, ModalGastoFijo, type ModoFijo } from './ModalGastoFijo'
import { VacioColumna } from './VacioColumna'

/**
 * Columna "Gastos fijos" de Mis gastos en compu. Lo mismo que PestanaGastosFijos: siempre los del mes actual (no
 * siguen al período), con su estado, el pago y el detalle.
 */
export function ColumnaFijos() {
  const delMes = useFijosDelMes()
  const [abierto, setAbierto] = useState<{ id: number; modo: ModoFijo } | null>(null)
  const datos = delMes.data
  // Si el fijo abierto ya no está (se dio de baja sin pagos este mes), el modal se cierra.
  const fijoAbierto = datos?.fijos.find((fijo) => fijo.gastoFijoId === abierto?.id)

  return (
    <ColumnaGastos
      titulo="Gastos fijos"
      bajada="Alquiler, luz, internet"
      resumen={datos && { total: datos.totalPagado, cantidad: datos.fijos.length }}
      nota={
        datos && (
          <p className="text-detalle">
            Pagado en {textoMes(datos.anio, datos.mes).toLowerCase()} · Pendiente{' '}
            <span className="font-semibold text-texto">{formatoPrecio(datos.totalPendiente)}</span>
          </p>
        )
      }
      boton={{ texto: 'Registrar gasto fijo', ruta: RUTA_NUEVO_GASTO_FIJO }}
    >
      {delMes.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : esPlanInsuficiente(delMes.error) ? (
        <AvisoPlanPro />
      ) : delMes.isError ? (
        <div className="p-4">
          <ErrorDeCarga error={delMes.error} onReintentar={() => void delMes.refetch()} />
        </div>
      ) : delMes.data.fijos.length === 0 ? (
        <VacioColumna
          titulo="Todavía no cargaste gastos fijos"
          texto="Cargá lo que pagás todos los meses para saber qué te falta pagar."
          boton={{ texto: 'Cargar un gasto fijo', ruta: RUTA_NUEVO_GASTO_FIJO }}
        />
      ) : (
        <ul className="divide-y divide-borde">
          {delMes.data.fijos.map((fijo) => {
            const monto = fijo.pago?.monto ?? fijo.monto
            const estado = fijo.estado === 'PAGADO' ? 'Pagado' : 'Pendiente'
            const categoria = categoriaDeFijo(fijo.concepto)
            return (
              <li key={fijo.gastoFijoId} className={cx(!fijo.activo && 'opacity-70')}>
                <FilaGastoCompu
                  nombre={fijo.concepto}
                  categoria={categoria}
                  detalles={[textoVencimiento(fijo.diaDelMes)]}
                  monto={monto}
                  estado={
                    <span className="flex flex-col items-end gap-1.5 xl:flex-row">
                      <EstadoFijo fijo={fijo} />
                      {!fijo.activo && <Chip>Dado de baja</Chip>}
                    </span>
                  }
                  etiqueta={`${fijo.concepto}, ${categoria}, ${formatoPrecio(monto)}, ${estado}`}
                  onAbrir={() => setAbierto({ id: fijo.gastoFijoId, modo: 'detalle' })}
                />
                {fijo.activo && fijo.estado === 'PENDIENTE' && (
                  <div className="pr-4 pb-3 pl-[68px]">
                    <Button
                      variant="secondary"
                      onClick={() => setAbierto({ id: fijo.gastoFijoId, modo: 'pagar' })}
                      aria-label={`Registrar pago de ${fijo.concepto}`}
                      className="min-h-9! px-4! text-[13px]!"
                    >
                      Registrar pago
                    </Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {datos && (
        <ModalGastoFijo
          key={abierto ? `${abierto.id}-${abierto.modo}` : 0}
          fijo={fijoAbierto}
          anio={datos.anio}
          mes={datos.mes}
          modoInicial={abierto?.modo ?? 'detalle'}
          onClose={() => setAbierto(null)}
        />
      )}
    </ColumnaGastos>
  )
}
