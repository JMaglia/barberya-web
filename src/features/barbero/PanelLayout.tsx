import { Outlet, useLocation } from 'react-router'
import { AppShell, BottomNav, BottomNavItem } from '../../components/ui'
import { EncabezadoPanel } from './EncabezadoPanel'
import { IconoAgenda, IconoAjustes, IconoClientes, IconoEstadisticas, IconoInicio } from './iconos'

const PESTANAS = [
  { to: '/panel', texto: 'Inicio', Icono: IconoInicio },
  { to: '/panel/agenda', texto: 'Agenda', Icono: IconoAgenda },
  { to: '/panel/clientes', texto: 'Clientes', Icono: IconoClientes },
  { to: '/panel/estadisticas', texto: 'Estadísticas', Icono: IconoEstadisticas },
  { to: '/panel/configuracion', texto: 'Ajustes', Icono: IconoAjustes },
]

/**
 * Estructura del panel. En las cinco pantallas principales, encabezado con el logo y barra abajo. Las internas
 * (altas, ficha, gastos, plan) van sin ninguno de los dos: su encabezado con "Volver" lo pone PantallaPanel.
 */
export function PanelLayout() {
  const { pathname } = useLocation()
  const ruta = pathname.replace(/\/+$/, '')
  const esPrincipal = PESTANAS.some(({ to }) => to === ruta)

  return (
    <AppShell
      header={esPrincipal && <EncabezadoPanel />}
      bottomNav={
        esPrincipal && (
          <BottomNav label="Secciones del panel">
            {PESTANAS.map(({ to, texto, Icono }) => (
              <BottomNavItem key={to} to={to} end label={texto} icon={<Icono size={22} />} />
            ))}
          </BottomNav>
        )
      }
    >
      <Outlet />
    </AppShell>
  )
}
