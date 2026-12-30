import { Outlet, useLocation } from 'react-router'
import { PopupAgregarAInicio } from '../../components/compartidos/PopupAgregarAInicio'
import { AppShell, BottomNav, BottomNavItem } from '../../components/ui'
import { EncabezadoPanel } from './EncabezadoPanel'
import { MenuLateral } from './MenuLateral'
import { SECCION_AJUSTES, SECCIONES_PRINCIPALES } from './secciones'

const PESTANAS = [...SECCIONES_PRINCIPALES, SECCION_AJUSTES]

/**
 * Estructura del panel. En el celular, las cinco pantallas principales llevan encabezado con el logo y barra abajo; las
 * internas (altas, ficha, gastos, plan) van sin ninguno de los dos: su encabezado con "Volver" lo pone PantallaPanel.
 * Desde lg, todas llevan el menú lateral en su lugar.
 */
export function PanelLayout() {
  const { pathname } = useLocation()
  const ruta = pathname.replace(/\/+$/, '')
  const esPrincipal = PESTANAS.some(({ to }) => to === ruta)

  return (
    <div className="lg:flex">
      <MenuLateral />
      <AppShell
        variant="panel"
        header={esPrincipal && <EncabezadoPanel />}
        bottomNav={
          esPrincipal && (
            <BottomNav label="Secciones del panel" className="lg:hidden">
              {PESTANAS.map(({ to, texto, Icono }) => (
                <BottomNavItem key={to} to={to} end label={texto} icon={<Icono size={22} />} />
              ))}
            </BottomNav>
          )
        }
      >
        <Outlet />
      </AppShell>
      {/* Nunca en las internas: ahí se está cargando algo. */}
      {esPrincipal && <PopupAgregarAInicio titulo="Tené tu agenda a mano" ruta="/panel" />}
    </div>
  )
}
