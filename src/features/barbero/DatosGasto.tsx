import type { GastoResponse } from '../../api/types'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { textoFechaGasto } from './gastos'

/** Datos de un gasto (detalle y "Gasto registrado"): concepto, categoría, monto, fecha y, si hay, cantidad. */
export function DatosGasto({ gasto }: { gasto: GastoResponse }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[15px]">
      <dt className="text-apagado">Concepto</dt>
      <dd className="font-semibold break-words text-texto">{gasto.descripcion}</dd>
      <dt className="text-apagado">Categoría</dt>
      <dd className="text-texto">{gasto.categoria?.nombre ?? 'Sin categoría'}</dd>
      <dt className="text-apagado">Monto</dt>
      <dd className="font-semibold text-texto">{formatoPrecio(gasto.monto)}</dd>
      <dt className="text-apagado">Fecha</dt>
      <dd className="text-texto">{textoFechaGasto(gasto.fecha)}</dd>
      {gasto.cantidad !== null && (
        <>
          <dt className="text-apagado">Cantidad</dt>
          <dd className="text-texto">
            {gasto.cantidad}
            {gasto.precioUnitario !== null && gasto.cantidad > 1 && (
              <span className="text-apagado"> · {formatoPrecio(gasto.precioUnitario)} c/u</span>
            )}
          </dd>
        </>
      )}
      {gasto.proveedor && (
        <>
          <dt className="text-apagado">Proveedor</dt>
          <dd className="text-texto">{gasto.proveedor.nombre}</dd>
        </>
      )}
    </dl>
  )
}
