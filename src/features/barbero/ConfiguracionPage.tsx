import {
  CalendarOff,
  Clock,
  CreditCard,
  LogOut,
  Pencil,
  ScrollText,
  Smartphone,
  Tag,
  Tags,
  Truck,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { GuiaInicioModal } from '../../components/compartidos/GuiaInicioModal'
import { Avatar, buttonClassName, Caption, Card, cx, ICON_PROPS, Spinner } from '../../components/ui'
import { useAgregarAInicio } from '../../lib/agregarAInicio'
import { claseFila } from '../../lib/estilos'
import { nombreZona } from '../../lib/zonasHorarias'
import { useBarberia, useHorarios, useServicios } from './consultas'
import { ContenidoFila } from './ContenidoFila'
import { RUTA_CATEGORIAS_GASTO } from './gastos'
import { resumenHorarios } from './horarios'
import { PantallaPanel } from './PantallaPanel'
import { RUTA_PROVEEDORES } from './proveedores'
import { resumenCancelacion } from './reglasReserva'
import { resumenServicios } from './servicios'
import { TarjetaApariencia } from './TarjetaApariencia'
import { TarjetaLink } from './TarjetaLink'
import { useCerrarSesion } from './useCerrarSesion'

/** Compu: las tarjetas en la primera columna y la lista de accesos en la segunda. La última fila absorbe lo que sobra. */
const grillaCompu =
  'lg:grid lg:grid-cols-2 lg:grid-rows-[auto_auto_auto_auto_1fr] lg:items-start lg:*:col-start-1'

/** Ajustes (diseño D4): datos de la barbería, link para compartir y accesos a cada sección. */
export function ConfiguracionPage() {
  const barberia = useBarberia()
  const servicios = useServicios()
  const horarios = useHorarios()
  const { cerrarSesion, saliendo } = useCerrarSesion()
  const { caso } = useAgregarAInicio()
  const [guiaAbierta, setGuiaAbierta] = useState(false)

  return (
    <PantallaPanel titulo="Ajustes" ancho="medio" className={cx(barberia.isSuccess && grillaCompu)}>
      {barberia.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : barberia.isError ? (
        <ErrorDeCarga error={barberia.error} onReintentar={() => void barberia.refetch()} />
      ) : (
        <>
          <Card className="flex items-center gap-3">
            <Avatar name={barberia.data.nombre} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold lg:whitespace-normal">{barberia.data.nombre}</p>
              <Caption className="truncate lg:whitespace-normal">
                {nombreZona(barberia.data.zonaHoraria)} ·{' '}
                <span className="whitespace-nowrap">{barberia.data.telefono}</span>
              </Caption>
            </div>
            <Link
              to="/panel/configuracion/datos"
              aria-label="Editar datos y link"
              className={buttonClassName('secondary', false, 'min-h-9 px-3.5 text-[13px]')}
            >
              <Pencil {...ICON_PROPS} size={16} aria-hidden />
              Editar
            </Link>
          </Card>

          <TarjetaLink slug={barberia.data.slug} compartirComo={barberia.data.nombre} />

          <Card padding="none" className="lg:col-start-2! lg:row-span-4 lg:row-start-2">
            <ul className="divide-y divide-borde">
              <li>
                <Link to="/panel/servicios" aria-label="Mis servicios y precios" className={claseFila}>
                  <ContenidoFila
                    icono={Tag}
                    texto="Mis servicios y precios"
                    detalle={resumenServicios(servicios.data)}
                  />
                </Link>
              </li>
              <li>
                <Link to="/panel/horarios" aria-label="Mis horarios" className={claseFila}>
                  <ContenidoFila
                    icono={Clock}
                    texto="Mis horarios"
                    detalle={resumenHorarios(horarios.data)}
                  />
                </Link>
              </li>
              <li>
                <Link to="/panel/horarios/bloqueos" aria-label="Bloquear días" className={claseFila}>
                  <ContenidoFila icono={CalendarOff} texto="Bloquear días" />
                </Link>
              </li>
              <li>
                <Link to="/panel/configuracion/reglas" aria-label="Reglas de reserva" className={claseFila}>
                  <ContenidoFila
                    icono={ScrollText}
                    texto="Reglas de reserva"
                    detalle={resumenCancelacion(barberia.data.cancelarHastaHoras)}
                  />
                </Link>
              </li>
              <li>
                <Link to="/panel/gastos" aria-label="Mis gastos" className={claseFila}>
                  <ContenidoFila icono={Wallet} texto="Mis gastos" />
                </Link>
              </li>
              <li>
                <Link to={RUTA_CATEGORIAS_GASTO} aria-label="Categorías de gastos" className={claseFila}>
                  <ContenidoFila icono={Tags} texto="Categorías de gastos" />
                </Link>
              </li>
              <li>
                <Link to={RUTA_PROVEEDORES} aria-label="Proveedores" className={claseFila}>
                  <ContenidoFila icono={Truck} texto="Proveedores" />
                </Link>
              </li>
            </ul>
          </Card>
        </>
      )}

      <TarjetaApariencia />

      <Card padding="none">
        <ul className="divide-y divide-borde">
          <li>
            <Link to="/panel/plan" aria-label="Plan BarberYA" className={claseFila}>
              <ContenidoFila icono={CreditCard} texto="Plan BarberYA" />
            </Link>
          </li>
          {caso !== 'agregada' && (
            <li>
              <button type="button" onClick={() => setGuiaAbierta(true)} className={claseFila}>
                <ContenidoFila icono={Smartphone} texto="Agregar a inicio" />
              </button>
              <GuiaInicioModal open={guiaAbierta} onClose={() => setGuiaAbierta(false)} ruta="/panel" />
            </li>
          )}
          <li>
            <button
              type="button"
              onClick={cerrarSesion}
              disabled={saliendo}
              className={`${claseFila} text-aviso`}
            >
              <LogOut {...ICON_PROPS} aria-hidden className="shrink-0" />
              <span className="flex-1 font-medium">Cerrar sesión</span>
            </button>
          </li>
        </ul>
      </Card>
    </PantallaPanel>
  )
}
