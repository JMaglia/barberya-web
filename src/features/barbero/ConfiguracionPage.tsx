import {
  CalendarOff,
  Clock,
  CreditCard,
  LogOut,
  Pencil,
  ScrollText,
  Tag,
  Tags,
  Truck,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import type { ServicioResponse } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { Avatar, buttonClassName, Caption, Card, ICON_PROPS, Spinner } from '../../components/ui'
import { claseFila } from '../../lib/estilos'
import { nombreZona } from '../../lib/zonasHorarias'
import { useBarberia, useHorarios, useServicios } from './consultas'
import { ContenidoFila } from './ContenidoFila'
import { RUTA_CATEGORIAS_GASTO } from './gastos'
import { resumenHorarios } from './horarios'
import { PantallaPanel } from './PantallaPanel'
import { RUTA_PROVEEDORES } from './proveedores'
import { resumenCancelacion } from './reglasReserva'
import { TarjetaLink } from './TarjetaLink'

/** "N servicios" activos; nada mientras carga o si falló (la fila igual lleva a la pantalla). */
function resumenServicios(servicios: ServicioResponse[] | undefined) {
  if (!servicios) return undefined
  const activos = servicios.filter((servicio) => servicio.activo).length
  if (activos === 0) return 'Sin servicios'
  return activos === 1 ? '1 servicio' : `${activos} servicios`
}

/** Ajustes (diseño D4): datos de la barbería, link para compartir y accesos a cada sección. */
export function ConfiguracionPage() {
  const barberia = useBarberia()
  const servicios = useServicios()
  const horarios = useHorarios()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [saliendo, setSaliendo] = useState(false)

  async function cerrarSesion() {
    setSaliendo(true)
    await logout()
    navigate('/', { replace: true })
  }

  return (
    <PantallaPanel titulo="Ajustes">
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
              <p className="truncate font-bold">{barberia.data.nombre}</p>
              <Caption className="truncate">
                {nombreZona(barberia.data.zonaHoraria)} · {barberia.data.telefono}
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

          <Card padding="none">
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

      <Card padding="none">
        <ul className="divide-y divide-borde">
          <li>
            <Link to="/panel/plan" aria-label="Plan BarberYA" className={claseFila}>
              <ContenidoFila icono={CreditCard} texto="Plan BarberYA" />
            </Link>
          </li>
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
