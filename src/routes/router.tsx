import { createBrowserRouter, type RouteObject } from 'react-router'
import { EntrarPage } from '../auth/EntrarPage'
import { RequireAuth } from '../auth/RequireAuth'
import { RequireRol } from '../auth/RequireRol'
import { AgendaPage } from '../features/barbero/AgendaPage'
import { ClientesPage } from '../features/barbero/ClientesPage'
import { ConfiguracionPage } from '../features/barbero/ConfiguracionPage'
import { EstadisticasPage } from '../features/barbero/EstadisticasPage'
import { GastosPage } from '../features/barbero/GastosPage'
import { PanelInicioPage } from '../features/barbero/PanelInicioPage'
import { PanelLayout } from '../features/barbero/PanelLayout'
import { PlanPage } from '../features/barbero/PlanPage'
import { BarberiaPage } from '../features/cliente/BarberiaPage'
import { InicioPage } from '../features/cliente/InicioPage'
import { MisTurnosPage } from '../features/cliente/MisTurnosPage'
import { NoEncontradoPage } from './NoEncontradoPage'
import { RaizLayout } from './RaizLayout'

// Las rutas estáticas le ganan a /:slug. Los slugs reservados sin pantalla (ej. /precios) los filtra BarberiaPage.
export const rutas: RouteObject[] = [
  {
    element: <RaizLayout />,
    children: [
      { index: true, element: <InicioPage /> },
      { path: 'entrar', element: <EntrarPage /> },
      {
        element: <RequireAuth />,
        children: [{ path: 'mis-turnos', element: <MisTurnosPage /> }],
      },
      {
        path: 'panel',
        element: <RequireRol rol="DUENO" />,
        children: [
          {
            element: <PanelLayout />,
            children: [
              { index: true, element: <PanelInicioPage /> },
              { path: 'agenda', element: <AgendaPage /> },
              { path: 'clientes', element: <ClientesPage /> },
              { path: 'gastos', element: <GastosPage /> },
              { path: 'estadisticas', element: <EstadisticasPage /> },
              { path: 'configuracion', element: <ConfiguracionPage /> },
              { path: 'plan', element: <PlanPage /> },
            ],
          },
        ],
      },
      // Vitrina de componentes, solo en desarrollo (en producción ni entra al bundle).
      ...(import.meta.env.DEV
        ? [
            {
              path: 'dev/componentes',
              lazy: () =>
                import('../features/dev/ComponentesPage').then((m) => ({ Component: m.ComponentesPage })),
            },
          ]
        : []),
      { path: ':slug', element: <BarberiaPage /> },
      { path: '*', element: <NoEncontradoPage /> },
    ],
  },
]

export const router = createBrowserRouter(rutas)
