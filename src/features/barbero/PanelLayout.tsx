import { NavLink, Outlet } from 'react-router'

const links = [
  { to: '/panel', texto: 'Inicio', end: true },
  { to: '/panel/agenda', texto: 'Agenda' },
  { to: '/panel/clientes', texto: 'Clientes' },
  { to: '/panel/gastos', texto: 'Gastos' },
  { to: '/panel/estadisticas', texto: 'Estadísticas' },
  { to: '/panel/configuracion', texto: 'Configuración' },
  { to: '/panel/plan', texto: 'Plan' },
]

export function PanelLayout() {
  return (
    <div>
      <nav className="flex flex-wrap gap-4 border-b border-borde px-5 py-2 text-sm font-medium">
        {links.map(({ to, texto, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => (isActive ? 'text-texto' : 'text-apagado hover:text-texto')}
          >
            {texto}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  )
}
