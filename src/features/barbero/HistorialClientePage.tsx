import { useParams } from 'react-router'
import { esApiError } from '../../api/errors'
import type { FichaClienteResponse, TurnoHistorialResponse } from '../../api/types'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { Button, Caption, Card, Chip, Label, Spinner } from '../../components/ui'
import { partesEnZona } from '../../lib/fechasEnZona'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { ZONA_POR_DEFECTO } from '../../lib/zonasHorarias'
import { estadoDe } from './agenda'
import { agruparPorAnio, idDeRuta } from './clientes'
import { useBarberia, useFichaCliente, useHistorialCliente } from './consultas'
import { ClienteNoEncontrado } from './FichaClientePage'
import { PantallaPanel } from './PantallaPanel'

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** Historial del cliente (B8): cortes y total gastado arriba, y los turnos agrupados por año, de a páginas. */
export function HistorialClientePage() {
  const id = idDeRuta(useParams().id)
  if (id === null) {
    return (
      <PantallaPanel titulo="Historial" volverA="/panel/clientes">
        <ClienteNoEncontrado />
      </PantallaPanel>
    )
  }
  return <Historial id={id} />
}

function Historial({ id }: { id: number }) {
  const ficha = useFichaCliente(id)

  return (
    <PantallaPanel
      titulo="Historial"
      bajada={ficha.data ? `Los turnos de ${ficha.data.nombre}` : undefined}
      volverA={`/panel/clientes/${id}`}
    >
      {ficha.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : ficha.isError ? (
        esApiError(ficha.error) && ficha.error.status === 404 ? (
          <ClienteNoEncontrado />
        ) : (
          <ErrorDeCarga error={ficha.error} onReintentar={() => void ficha.refetch()} />
        )
      ) : (
        <ContenidoHistorial cliente={ficha.data} />
      )}
    </PantallaPanel>
  )
}

function ContenidoHistorial({ cliente }: { cliente: FichaClienteResponse }) {
  const historial = useHistorialCliente(cliente.id)
  const zona = useBarberia().data?.zonaHoraria ?? ZONA_POR_DEFECTO

  return (
    <>
      <dl className="grid grid-cols-2 gap-2">
        <Card padding="sm" className="flex flex-col gap-1">
          <dt className="text-detalle">Cortes</dt>
          <dd className="font-titulo text-lg font-bold">{cliente.resumen.turnosCompletados}</dd>
        </Card>
        <Card padding="sm" className="flex flex-col gap-1">
          <dt className="text-detalle">Total gastado</dt>
          <dd className="font-titulo text-lg font-bold">{formatoPrecio(cliente.resumen.totalGastado)}</dd>
        </Card>
      </dl>

      {historial.isPending ? (
        <div className="flex justify-center py-6">
          <Spinner size={22} />
        </div>
      ) : historial.isError ? (
        <ErrorDeCarga error={historial.error} onReintentar={() => void historial.refetch()} />
      ) : (
        <>
          <TurnosPorAnio turnos={historial.data.pages.flatMap((pagina) => pagina.contenido)} zona={zona} />

          {historial.hasNextPage && (
            <Button
              variant="secondary"
              fullWidth
              loading={historial.isFetchingNextPage}
              onClick={() => void historial.fetchNextPage()}
            >
              Ver más
            </Button>
          )}
        </>
      )}
    </>
  )
}

/** Turnos agrupados por año: día y mes, servicio, duración y precio; los no completados con su estado. */
function TurnosPorAnio({ turnos, zona }: { turnos: TurnoHistorialResponse[]; zona: string }) {
  if (turnos.length === 0) return <Caption>Todavía no tiene turnos.</Caption>
  return agruparPorAnio(turnos, zona).map((grupo) => (
    <section key={grupo.anio} className="flex flex-col gap-2">
      <Label as="h2">{grupo.anio}</Label>
      <Card padding="none">
        <ul className="divide-y divide-borde" aria-label={`Turnos de ${grupo.anio}`}>
          {grupo.turnos.map((turno) => {
            const p = partesEnZona(turno.inicio, zona)
            return (
              <li key={turno.id} className="flex items-center gap-3 px-4 py-3">
                <span className="flex w-10 shrink-0 flex-col items-center leading-tight">
                  <span className="font-titulo text-lg font-bold">{p.dia}</span>
                  <span className="text-detalle">{MESES[p.mes - 1]}</span>
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate font-semibold">{turno.servicio.nombre}</span>
                  <span className="text-detalle">{turno.servicio.duracionMin} min</span>
                  {turno.estado !== 'COMPLETADO' && (
                    <Chip className="self-start">{estadoDe(turno).texto}</Chip>
                  )}
                </span>
                <span className="shrink-0 font-semibold">{formatoPrecio(turno.precio)}</span>
              </li>
            )
          })}
        </ul>
      </Card>
    </section>
  ))
}
