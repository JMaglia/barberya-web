import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { DiaAgenda, EstadisticasMesResponse } from '../../api/types'
import { Caption, Card, cx, EmptyState, Label, Spinner } from '../../components/ui'
import { esPlanInsuficiente } from '../../lib/errores'
import { DATO_COMPU, linkTexto, RESUMEN_COMPU } from '../../lib/estilos'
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
import {
  IconoAgenda,
  IconoCancelado,
  IconoCheck,
  IconoCortes,
  IconoEstadisticas,
  IconoEvolucion,
  IconoGastos,
  IconoIngresos,
  IconoReloj,
} from './iconos'
import { PantallaPanel } from './PantallaPanel'
import { SelectorPastilla } from './SelectorPastilla'
import { Variacion } from './Variacion'

const foco = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto'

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
  if (barberia.isSuccess) return <ContenidoEstadisticas zona={barberia.data.zonaHoraria} />
  return (
    <PantallaPanel titulo="Estadísticas" ancho="ancho">
      {barberia.isError ? (
        <ErrorDeCargaConEspera error={barberia.error} onReintentar={() => void barberia.refetch()} />
      ) : (
        <Cargando />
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
  const esActual = claveMes(elegido) === claveMes(actual)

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

  const planInsuficiente = esPlanInsuficiente(mes.error)

  return (
    <PantallaPanel
      titulo="Estadísticas"
      ancho="ancho"
      acciones={
        !planInsuficiente && (
          <SelectorPastilla
            label="Mes"
            valor={claveMes(elegido)}
            onCambiar={elegir}
            icono={<IconoAgenda size={18} />}
            opciones={elegibles.map((m) => ({
              valor: claveMes(m),
              texto: m.anio === actual.anio ? nombreMes(m.mes) : `${nombreMes(m.mes)} ${m.anio}`,
            }))}
          />
        )
      }
    >
      {planInsuficiente ? (
        <AvisoPlanPro />
      ) : mes.isPending ? (
        <Cargando />
      ) : mes.isError ? (
        <ErrorDeCargaConEspera error={mes.error} onReintentar={() => void mes.refetch()} />
      ) : sinDatos(mes.data) ? (
        <EmptyState
          icon={<IconoEstadisticas />}
          title="Todavía no hay datos de este mes"
          text="Cuando completes turnos o cargues gastos, los vas a ver acá."
        />
      ) : (
        <Bloques
          elegido={elegido}
          hastaDia={esActual ? hoy.dia : null}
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
    </PantallaPanel>
  )
}

type BloquesProps = {
  elegido: Mes
  /** En el mes actual, el día de hoy: la línea de ingresos termina ahí. null en los meses que ya pasaron. */
  hastaDia: number | null
  datos: EstadisticasMesResponse
  /** Pueden no haber llegado (o haber fallado): entonces no hay variación de gastos, ganancia ni cancelados. */
  anterior: EstadisticasMesResponse | undefined
  anteanterior: EstadisticasMesResponse | undefined
  errorComparacion: unknown
  onReintentarComparacion: () => void
}

function Bloques({
  elegido,
  hastaDia,
  datos,
  anterior,
  anteanterior,
  errorComparacion,
  onReintentarComparacion,
}: BloquesProps) {
  const rango = rangoDelMes(elegido)
  const diasDelMes = Number(rango.hasta.slice(8, 10))
  const agenda = useAgenda(rango.desde, rango.hasta, false)
  const gastos = useGastos(rango.desde, rango.hasta)
  const fijos = useFijosDeMes(elegido.anio, elegido.mes)
  const dias = agenda.data?.dias ?? []

  const errorAgenda = agenda.isError && (
    <ErrorDeCargaConEspera error={agenda.error} onReintentar={() => void agenda.refetch()} />
  )

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-6">
      <Card
        padding="none"
        className={cx('flex flex-col gap-3.5 p-[18px] lg:col-span-6 lg:grid-cols-4', RESUMEN_COMPU)}
      >
        <div className={cx('flex min-w-0 flex-col gap-1', DATO_COMPU, datoEnCompu)}>
          <p className="flex items-center gap-1.5 text-[13px] text-apagado lg:gap-2 xl:gap-3 xl:text-sm">
            <IconoEnCompu>
              <IconoEstadisticas size={16} className="text-texto" />
            </IconoEnCompu>
            Ganancia neta
          </p>
          <p className={cx('font-titulo text-[34px] leading-tight font-bold tracking-tight', numeroEnCompu)}>
            {formatoPrecio(datos.resultado)}
          </p>
          {anterior && <Variacion datos={variacion(datos.resultado, anterior.resultado)} />}
        </div>
        <div className="grid grid-cols-3 gap-2 lg:contents">
          <Mini
            titulo="Ingresos"
            icono={<IconoIngresos size={16} className="text-disponible" />}
            valor={formatoPrecio(datos.facturacion)}
          >
            <Variacion datos={variacion(datos.facturacion, datos.mesAnterior.facturacion)} />
          </Mini>
          <Mini
            titulo="Gastos"
            icono={<IconoGastos size={16} className="text-aviso" />}
            valor={formatoPrecio(datos.gastos.total)}
            a="/panel/gastos"
          >
            {anterior && <Variacion datos={variacion(datos.gastos.total, anterior.gastos.total, true)} />}
          </Mini>
          <Mini
            titulo="Cortes"
            icono={<IconoCortes size={16} className="text-crema" />}
            valor={String(datos.cortes)}
          >
            <Variacion datos={variacion(datos.cortes, datos.mesAnterior.cortes)} />
          </Mini>
        </div>
        <Caption className="lg:order-first lg:col-span-4">Variación respecto del mes anterior</Caption>
      </Card>
      {errorComparacion != null && (
        <div className="lg:col-span-6">
          <ErrorDeCargaConEspera error={errorComparacion} onReintentar={onReintentarComparacion} />
        </div>
      )}

      <Bloque titulo="Evolución de ingresos" icono={<IconoEvolucion size={16} />} className="lg:col-span-4">
        {agenda.isPending ? (
          <Cargando />
        ) : (
          errorAgenda || <EvolucionIngresos dias={dias} hastaDia={hastaDia} diasDelMes={diasDelMes} />
        )}
      </Bloque>

      <Bloque
        titulo="Gastos del mes"
        className="lg:col-span-2"
        icono={<IconoGastos size={16} />}
        accion={
          <Link to="/panel/gastos" className={cx(linkTexto, 'text-[13px]')}>
            Ver todos
          </Link>
        }
      >
        <p className="font-titulo text-[26px] leading-none font-bold">{formatoPrecio(datos.gastos.total)}</p>
        <BarraPartes
          titulo="Gastos fijos y variables"
          partes={[
            { etiqueta: 'Fijos', valor: datos.gastos.fijos.total },
            { etiqueta: 'Variables', valor: datos.gastos.variables },
          ]}
        />
        {/* Con la columna angosta (hasta 1280px), una lista debajo de la otra. */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-1 xl:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <Label as="h3">Fijos</Label>
            {fijos.isPending ? (
              <Spinner size={20} />
            ) : fijos.isError ? (
              <ErrorDeCargaConEspera error={fijos.error} onReintentar={() => void fijos.refetch()} />
            ) : fijos.data.fijos.length === 0 ? (
              <Caption>No tenés gastos fijos.</Caption>
            ) : (
              <ul className="flex flex-col gap-2.5" aria-label="Gastos fijos">
                {fijos.data.fijos.map((fijo) => {
                  const pagado = fijo.estado === 'PAGADO'
                  return (
                    <li key={fijo.gastoFijoId} className="flex items-start justify-between gap-2">
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-sm">{fijo.concepto}</span>
                        <span className="text-sm font-semibold">
                          {formatoPrecio(fijo.pago?.monto ?? fijo.monto)}
                        </span>
                      </span>
                      <span
                        className={cx('mt-0.5 shrink-0', pagado ? 'text-disponible' : 'text-aviso')}
                        title={pagado ? 'Pagado' : 'Pendiente'}
                      >
                        {pagado ? <IconoCheck size={16} /> : <IconoReloj size={16} />}
                        <span className="sr-only">{pagado ? 'Pagado' : 'Pendiente'}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <Label as="h3">Variables</Label>
            {gastos.isPending ? (
              <Spinner size={20} />
            ) : gastos.isError ? (
              <ErrorDeCargaConEspera error={gastos.error} onReintentar={() => void gastos.refetch()} />
            ) : (
              <VariablesPorCategoria totales={variablesPorCategoria(gastos.data)} />
            )}
          </div>
        </div>
        {agenda.isSuccess && <MensajeCobertura datos={datos} dias={dias} />}
      </Bloque>

      <Bloque titulo="Servicios más pedidos" icono={<IconoCortes size={16} />} className="lg:col-span-2">
        {agenda.isPending ? <Cargando /> : errorAgenda || <ServiciosMasPedidos dias={dias} />}
      </Bloque>

      <Bloque titulo="Días con más turnos" icono={<IconoReloj size={16} />} className="lg:col-span-2">
        <BarrasColumnas
          titulo="Turnos completados por día de la semana"
          items={semanaDeLunes(datos.diasConMasTurnos).map((d) => ({
            etiqueta: diaSemanaCorto(d.diaSemana),
            valor: d.completados,
          }))}
        />
      </Bloque>

      <Bloque titulo="Turnos cancelados" icono={<IconoCancelado size={16} />} className="lg:col-span-2">
        <div>
          <p className="flex items-baseline gap-2">
            <span className="font-titulo text-[26px] leading-none font-bold">{datos.cancelados}</span>
            {anterior && <Variacion datos={variacion(datos.cancelados, anterior.cancelados, true)} />}
          </p>
          {datos.noVinieron > 0 && (
            <p className="mt-1 text-[13px] text-texto-suave">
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
            resaltar={[2]}
            tono="aviso"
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

function Bloque({
  titulo,
  icono,
  accion,
  className,
  children,
}: {
  titulo: string
  icono: ReactNode
  accion?: ReactNode
  /** Su lugar en la grilla de compu. */
  className?: string
  children: ReactNode
}) {
  return (
    <Card padding="none" className={cx('flex min-w-0 flex-col gap-4 p-[18px] lg:p-5', className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-sans text-etiqueta tracking-[.16em]">
          <span className="text-texto">{icono}</span>
          {titulo}
        </h2>
        {accion}
      </div>
      {children}
    </Card>
  )
}

/** Los cuatro números en compu: el ícono en un cuadradito, el texto al lado y el número grande abajo. */
const datoEnCompu = 'lg:gap-1.5'
const numeroEnCompu = 'lg:text-[20px] xl:text-[30px]'

/** El ícono del número: en compu toma el fondo de un Mosaico. */
function IconoEnCompu({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span
      className={cx(
        'lg:inline-flex lg:size-8 lg:shrink-0 xl:size-9 lg:items-center lg:justify-center lg:rounded-xl lg:bg-neutro-bg lg:[&>svg]:size-5',
        className,
      )}
    >
      {children}
    </span>
  )
}

/** Mini tarjeta del resumen. Con `a`, es un link. */
function Mini({
  titulo,
  icono,
  valor,
  a,
  children,
}: {
  titulo: string
  icono: ReactNode
  valor: string
  a?: string
  children?: ReactNode
}) {
  const contenido = (
    <>
      <span className="flex items-center gap-1.5 text-xs text-apagado lg:gap-2 lg:text-[13px] xl:gap-3 xl:text-sm">
        {titulo}
        <IconoEnCompu className="ml-auto lg:order-first lg:ml-0">{icono}</IconoEnCompu>
      </span>
      <span
        className={cx(
          'mt-1 block truncate text-[17px] font-bold lg:mt-0 lg:max-w-full lg:font-titulo lg:leading-tight lg:tracking-tight',
          numeroEnCompu,
        )}
      >
        {valor}
      </span>
      {children}
    </>
  )
  const clases = cx(
    'flex min-w-0 flex-col items-start rounded-xl bg-neutro-bg/60 px-2.5 py-2.5',
    DATO_COMPU,
    datoEnCompu,
  )
  if (!a) return <div className={clases}>{contenido}</div>
  return (
    <Link to={a} className={cx(clases, 'transition hover:bg-neutro-bg', foco)}>
      {contenido}
    </Link>
  )
}

function EvolucionIngresos({
  dias,
  hastaDia,
  diasDelMes,
}: {
  dias: DiaAgenda[]
  hastaDia: number | null
  diasDelMes: number
}) {
  // En el mes actual la línea termina hoy: los días que vienen todavía no tienen ingresos.
  const ingresos = ingresosPorDia(dias).filter((i) => hastaDia === null || i.dia <= hastaDia)
  const mejor = mejorDia(ingresos)
  return (
    <>
      <GraficoLinea ingresos={ingresos} diasDelMes={diasDelMes} />
      <Caption>
        {mejor
          ? `Mejor día: el ${mejor.dia}, con ${formatoPrecio(mejor.monto)}`
          : 'Todavía no completaste turnos este mes.'}
      </Caption>
    </>
  )
}

function ServiciosMasPedidos({ dias }: { dias: DiaAgenda[] }) {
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
  if (totales.length === 0) return <Caption>Sin gastos variables.</Caption>
  return (
    <ul className="flex flex-col gap-2.5" aria-label="Gastos variables por categoría">
      {totales.map((t) => (
        <li key={t.nombre} className="flex min-w-0 flex-col">
          <span className="truncate text-sm">{t.nombre}</span>
          <span className="text-sm font-semibold">{formatoPrecio(t.total)}</span>
        </li>
      ))}
    </ul>
  )
}

function MensajeCobertura({ datos, dias }: { datos: EstadisticasMesResponse; dias: DiaAgenda[] }) {
  const cobertura = coberturaFijos(datos, dias)
  if (!cobertura) return null
  return (
    <p className="rounded-xl bg-disponible-bg px-4 py-3 text-sm font-medium text-disponible">
      Cubriste tus gastos fijos con {cobertura.cortes} {cobertura.cortes === 1 ? 'corte' : 'cortes'}. Desde el
      día {cobertura.dia}, lo que entra ya es ganancia.
    </p>
  )
}
