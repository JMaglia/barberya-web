import { BarChart3 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { EstadisticasMesResponse } from '../../api/types'
import {
  Caption,
  Card,
  Chip,
  cx,
  EmptyState,
  ICON_PROPS,
  Label,
  SelectField,
  Spinner,
} from '../../components/ui'
import { esPlanInsuficiente } from '../../lib/errores'
import { linkTexto } from '../../lib/estilos'
import { partesEnZona } from '../../lib/fechasEnZona'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { diaSemanaCorto, nombreMes } from '../../lib/textoFechas'
import { AvisoPlanPro } from './AvisoPlanPro'
import { BarraPartes } from './BarraPartes'
import { BarrasColumnas } from './BarrasColumnas'
import { BarrasHorizontales } from './BarrasHorizontales'
import { useAgenda, useBarberia, useEstadisticasMes, useFijosDeMes, useGastos } from './consultas'
import { ErrorDeCargaConEspera } from './ErrorDeCargaConEspera'
import {
  claveMes,
  coberturaFijos,
  ingresosPorDia,
  mejorDia,
  mesDesdeUrl,
  mesesSeleccionables,
  rangoDelMes,
  semanaDeLunes,
  serviciosMasPedidos,
  sinDatos,
  sumarMeses,
  variablesPorCategoria,
  variacion,
  type Mes,
} from './estadisticas'
import { GraficoLinea } from './GraficoLinea'
import { PantallaPanel } from './PantallaPanel'
import { Variacion } from './Variacion'

function Cargando() {
  return (
    <div className="flex justify-center py-10">
      <Spinner size={28} />
    </div>
  )
}

/**
 * Estadísticas del mes (diseño D1, vacío EV4). El mes va en la URL (`mes=2026-10`; sin él, el actual en la zona de
 * la barbería). Lo que no trae /estadisticas/mes sale de la agenda, los gastos y los fijos del mismo mes.
 */
export function EstadisticasPage() {
  const barberia = useBarberia()
  return (
    <PantallaPanel titulo="Estadísticas">
      {barberia.isPending ? (
        <Cargando />
      ) : barberia.isError ? (
        <ErrorDeCargaConEspera error={barberia.error} onReintentar={() => void barberia.refetch()} />
      ) : (
        <ContenidoEstadisticas zona={barberia.data.zonaHoraria} />
      )}
    </PantallaPanel>
  )
}

function ContenidoEstadisticas({ zona }: { zona: string }) {
  const [params, setParams] = useSearchParams()
  const hoy = partesEnZona(new Date(), zona)
  const actual: Mes = { anio: hoy.anio, mes: hoy.mes }
  const elegibles = mesesSeleccionables(actual)
  const elegido = mesDesdeUrl(params.get('mes'), elegibles) ?? actual
  const anterior = sumarMeses(elegido, -1)
  const anteanterior = sumarMeses(elegido, -2)

  const mes = useEstadisticasMes(elegido.anio, elegido.mes)
  // Para comparar: gastos, resultado y cancelados del mes anterior, y los cancelados de hace dos meses.
  const mesAnterior = useEstadisticasMes(anterior.anio, anterior.mes)
  const mesAnteanterior = useEstadisticasMes(anteanterior.anio, anteanterior.mes)

  function elegir(valor: string) {
    setParams(
      (anteriores) => {
        const nuevos = new URLSearchParams(anteriores)
        if (valor === claveMes(actual)) nuevos.delete('mes')
        else nuevos.set('mes', valor)
        return nuevos
      },
      { replace: true },
    )
  }

  if (esPlanInsuficiente(mes.error)) return <AvisoPlanPro />

  return (
    <>
      <SelectField label="Mes" value={claveMes(elegido)} onChange={(e) => elegir(e.target.value)}>
        {elegibles.map((m) => (
          <option key={claveMes(m)} value={claveMes(m)}>
            {m.anio === actual.anio ? nombreMes(m.mes) : `${nombreMes(m.mes)} ${m.anio}`}
          </option>
        ))}
      </SelectField>

      {mes.isPending ? (
        <Cargando />
      ) : mes.isError ? (
        <ErrorDeCargaConEspera error={mes.error} onReintentar={() => void mes.refetch()} />
      ) : sinDatos(mes.data) ? (
        <EmptyState
          icon={<BarChart3 {...ICON_PROPS} aria-hidden />}
          title="Todavía no hay datos de este mes"
          text="Cuando completes turnos o cargues gastos, los vas a ver acá."
        />
      ) : (
        <Bloques
          elegido={elegido}
          datos={mes.data}
          anterior={mesAnterior.data}
          anteanterior={mesAnteanterior.data}
          errorComparacion={mesAnterior.error ?? mesAnteanterior.error}
          onReintentarComparacion={() => {
            if (mesAnterior.isError) void mesAnterior.refetch()
            if (mesAnteanterior.isError) void mesAnteanterior.refetch()
          }}
        />
      )}
    </>
  )
}

type BloquesProps = {
  elegido: Mes
  datos: EstadisticasMesResponse
  /** Pueden no haber llegado (o haber fallado): entonces no hay variación de gastos, ganancia ni cancelados. */
  anterior: EstadisticasMesResponse | undefined
  anteanterior: EstadisticasMesResponse | undefined
  errorComparacion: unknown
  onReintentarComparacion: () => void
}

function Bloques({
  elegido,
  datos,
  anterior,
  anteanterior,
  errorComparacion,
  onReintentarComparacion,
}: BloquesProps) {
  const rango = rangoDelMes(elegido)
  const agenda = useAgenda(rango.desde, rango.hasta, false)
  const gastos = useGastos(rango.desde, rango.hasta)
  const fijos = useFijosDeMes(elegido.anio, elegido.mes)
  const dias = agenda.data?.dias ?? []

  const errorAgenda = agenda.isError && (
    <ErrorDeCargaConEspera error={agenda.error} onReintentar={() => void agenda.refetch()} />
  )

  return (
    <div className="flex flex-col gap-4">
      <Card padding="lg" className="flex flex-col gap-4">
        <div>
          <Label>Ganancia neta</Label>
          <p className="mt-1 font-titulo text-titulo-grande font-bold">{formatoPrecio(datos.resultado)}</p>
          {anterior && <Variacion datos={variacion(datos.resultado, anterior.resultado)} />}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Mini titulo="Ingresos" valor={formatoPrecio(datos.facturacion)}>
            <Variacion datos={variacion(datos.facturacion, datos.mesAnterior.facturacion)} />
          </Mini>
          <Mini titulo="Gastos" valor={formatoPrecio(datos.gastos.total)} a="/panel/gastos">
            {anterior && <Variacion datos={variacion(datos.gastos.total, anterior.gastos.total, true)} />}
          </Mini>
          <Mini titulo="Cortes" valor={String(datos.cortes)}>
            <Variacion datos={variacion(datos.cortes, datos.mesAnterior.cortes)} />
          </Mini>
        </div>
        <Caption>Variación respecto del mes anterior</Caption>
      </Card>
      {errorComparacion != null && (
        <ErrorDeCargaConEspera error={errorComparacion} onReintentar={onReintentarComparacion} />
      )}

      <Bloque titulo="Evolución de ingresos">
        {agenda.isPending ? <Cargando /> : errorAgenda || <EvolucionIngresos dias={dias} />}
      </Bloque>

      <Bloque
        titulo="Gastos del mes"
        accion={
          <Link to="/panel/gastos" className={cx(linkTexto, 'text-detalle')}>
            Ver todos
          </Link>
        }
      >
        <p className="font-titulo text-titulo font-bold">{formatoPrecio(datos.gastos.total)}</p>
        <BarraPartes
          titulo="Gastos fijos y variables"
          partes={[
            { etiqueta: 'Fijos', valor: datos.gastos.fijos.total },
            { etiqueta: 'Variables', valor: datos.gastos.variables },
          ]}
        />
        {fijos.isPending ? (
          <Cargando />
        ) : fijos.isError ? (
          <ErrorDeCargaConEspera error={fijos.error} onReintentar={() => void fijos.refetch()} />
        ) : (
          fijos.data.fijos.length > 0 && (
            <div className="flex flex-col gap-2">
              <Label as="h3">Fijos</Label>
              <ul className="flex flex-col gap-2" aria-label="Gastos fijos">
                {fijos.data.fijos.map((fijo) => (
                  <li key={fijo.gastoFijoId} className="flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate">{fijo.concepto}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="font-semibold">{formatoPrecio(fijo.pago?.monto ?? fijo.monto)}</span>
                      <Chip variant={fijo.estado === 'PAGADO' ? 'disponible' : 'neutro'}>
                        {fijo.estado === 'PAGADO' ? 'Pagado' : 'Pendiente'}
                      </Chip>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )
        )}
        {gastos.isPending ? (
          <Cargando />
        ) : gastos.isError ? (
          <ErrorDeCargaConEspera error={gastos.error} onReintentar={() => void gastos.refetch()} />
        ) : (
          <VariablesPorCategoria totales={variablesPorCategoria(gastos.data)} />
        )}
        {agenda.isSuccess && <MensajeCobertura datos={datos} dias={dias} />}
      </Bloque>

      <Bloque titulo="Servicios más pedidos">
        {agenda.isPending ? <Cargando /> : errorAgenda || <ServiciosMasPedidos dias={dias} />}
      </Bloque>

      <Bloque titulo="Días con más turnos">
        <BarrasColumnas
          titulo="Turnos completados por día de la semana"
          items={semanaDeLunes(datos.diasConMasTurnos).map((d) => ({
            etiqueta: diaSemanaCorto(d.diaSemana),
            valor: d.completados,
          }))}
        />
      </Bloque>

      <Bloque titulo="Turnos cancelados">
        <div>
          <p className="flex items-baseline gap-2">
            <span className="font-titulo text-titulo font-bold">{datos.cancelados}</span>
            {anterior && <Variacion datos={variacion(datos.cancelados, anterior.cancelados, true)} />}
          </p>
          {datos.noVinieron > 0 && (
            <p className="text-texto-suave">
              {datos.noVinieron === 1
                ? 'y 1 no vino sin avisar'
                : `y ${datos.noVinieron} no vinieron sin avisar`}
            </p>
          )}
        </div>
        {anterior && anteanterior && (
          <BarrasColumnas
            titulo="Turnos cancelados en los últimos 3 meses"
            alto="h-16"
            resaltar={2}
            items={[
              { etiqueta: nombreMes(anteanterior.mes).slice(0, 3), valor: anteanterior.cancelados },
              { etiqueta: nombreMes(anterior.mes).slice(0, 3), valor: anterior.cancelados },
              { etiqueta: nombreMes(datos.mes).slice(0, 3), valor: datos.cancelados },
            ]}
          />
        )}
      </Bloque>
    </div>
  )
}

function Bloque({ titulo, accion, children }: { titulo: string; accion?: ReactNode; children: ReactNode }) {
  return (
    <Card padding="lg" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-titulo text-lg font-bold">{titulo}</h2>
        {accion}
      </div>
      {children}
    </Card>
  )
}

/** Mini tarjeta del resumen. Con `a`, es un link. */
function Mini({ titulo, valor, a, children }: { titulo: string; valor: string; a?: string; children?: ReactNode }) {
  const contenido = (
    <>
      <span className="block text-detalle">{titulo}</span>
      <span className="block truncate font-semibold">{valor}</span>
      {children}
    </>
  )
  const clases = 'block min-w-0 rounded-swatch bg-neutro-bg px-3 py-2'
  if (!a) return <div className={clases}>{contenido}</div>
  return (
    <Link
      to={a}
      className={cx(
        clases,
        'transition hover:bg-borde focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
      )}
    >
      {contenido}
    </Link>
  )
}

function EvolucionIngresos({ dias }: { dias: Parameters<typeof ingresosPorDia>[0] }) {
  const ingresos = ingresosPorDia(dias)
  const mejor = mejorDia(ingresos)
  return (
    <>
      <GraficoLinea ingresos={ingresos} />
      <Caption>
        {mejor
          ? `Mejor día: el ${mejor.dia}, con ${formatoPrecio(mejor.monto)}`
          : 'Todavía no completaste turnos este mes.'}
      </Caption>
    </>
  )
}

function ServiciosMasPedidos({ dias }: { dias: Parameters<typeof serviciosMasPedidos>[0] }) {
  const servicios = serviciosMasPedidos(dias)
  if (servicios.length === 0) return <Caption>Todavía no completaste turnos este mes.</Caption>
  return (
    <BarrasHorizontales
      titulo="Servicios más pedidos"
      items={servicios.map((s) => ({ etiqueta: s.nombre, valor: s.cantidad }))}
    />
  )
}

function VariablesPorCategoria({ totales }: { totales: ReturnType<typeof variablesPorCategoria> }) {
  if (totales.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <Label as="h3">Variables por categoría</Label>
      <ul className="flex flex-col gap-2" aria-label="Gastos variables por categoría">
        {totales.map((t) => (
          <li key={t.nombre} className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate">{t.nombre}</span>
            <span className="shrink-0 font-semibold">{formatoPrecio(t.total)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function MensajeCobertura({
  datos,
  dias,
}: {
  datos: EstadisticasMesResponse
  dias: Parameters<typeof coberturaFijos>[1]
}) {
  const cobertura = coberturaFijos(datos, dias)
  if (!cobertura) return null
  return (
    <p className="rounded-swatch bg-disponible-bg px-4 py-3 text-[15px] font-medium text-disponible">
      Cubriste tus gastos fijos con {cobertura.cortes} {cobertura.cortes === 1 ? 'corte' : 'cortes'}. Desde el
      día {cobertura.dia}, lo que entra ya es ganancia.
    </p>
  )
}
