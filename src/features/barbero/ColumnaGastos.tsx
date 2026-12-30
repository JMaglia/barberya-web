import { useId, type ReactNode } from 'react'
import { Link } from 'react-router'
import { buttonClassName, Card } from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { IconoMasCirculo } from './iconos'

type ColumnaGastosProps = {
  titulo: string
  bajada: string
  /** undefined mientras carga o si falló. */
  resumen?: { total: number; cantidad: number }
  /** Aclaración debajo del encabezado (ej. el mes de los fijos). */
  nota?: ReactNode
  boton: { texto: string; ruta: string }
  children: ReactNode
}

/** Una de las dos columnas de Mis gastos en compu: encabezado con el total, el alta y la lista. */
export function ColumnaGastos({ titulo, bajada, resumen, nota, boton, children }: ColumnaGastosProps) {
  const idTitulo = useId()
  return (
    <Card padding="none" role="region" aria-labelledby={idTitulo} className="min-w-0 overflow-hidden">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={idTitulo} className="text-lg font-bold">
              {titulo}
            </h2>
            <p className="text-detalle">{bajada}</p>
          </div>
          {resumen && (
            <div className="shrink-0 text-right">
              <p className="font-titulo text-lg font-bold">{formatoPrecio(resumen.total)}</p>
              <p className="text-detalle">
                {resumen.cantidad} {resumen.cantidad === 1 ? 'gasto' : 'gastos'}
              </p>
            </div>
          )}
        </div>
        <Link to={boton.ruta} className={buttonClassName('primary', true)}>
          <IconoMasCirculo className="shrink-0" />
          {boton.texto}
        </Link>
        {nota}
      </div>
      <div className="border-t border-borde">{children}</div>
    </Card>
  )
}
