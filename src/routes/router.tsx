import type { ComponentType } from 'react'
import { createBrowserRouter, type RouteObject } from 'react-router'
import { RequireAuth } from '../auth/RequireAuth'
import { RequireCliente } from '../auth/RequireCliente'
import { RequireRol } from '../auth/RequireRol'
import { CompletarPerfilPage } from '../features/cliente/auth/CompletarPerfilPage'
import { IngresarClientePage } from '../features/cliente/auth/IngresarClientePage'
import { BarberiaPage } from '../features/cliente/BarberiaPage'
import { InicioPage } from '../features/cliente/InicioPage'
import { MiCuentaPage } from '../features/cliente/cuenta/MiCuentaPage'
import { MisTurnosPage } from '../features/cliente/MisTurnosPage'
import { ReservarPage } from '../features/cliente/reserva/ReservarPage'
import { TurnoConfirmadoPage } from '../features/cliente/reserva/TurnoConfirmadoPage'
import { ErrorDeRuta } from './ErrorDeRuta'
import { NoEncontradoPage } from './NoEncontradoPage'
import { RaizLayout } from './RaizLayout'

/** Las pantallas del barbero se cargan recién al entrar (code splitting): el cliente que abre /:slug no baja el panel. */
function pantalla<K extends string>(cargar: () => Promise<Record<K, ComponentType>>, nombre: K) {
  return () => cargar().then((modulo) => ({ Component: modulo[nombre] }))
}

// Las rutas estáticas le ganan a /:slug. Los slugs reservados sin pantalla (ej. /precios) los filtra BarberiaPage.
export const rutas: RouteObject[] = [
  {
    element: <RaizLayout />,
    errorElement: <ErrorDeRuta />,
    children: [
      { index: true, element: <InicioPage /> },
      { path: 'entrar', lazy: pantalla(() => import('../features/barbero/IngresarPage'), 'IngresarPage') },
      { path: 'registro', lazy: pantalla(() => import('../features/barbero/RegistroPage'), 'RegistroPage') },
      {
        path: 'recuperar',
        lazy: pantalla(() => import('../features/barbero/RecuperarPage'), 'RecuperarPage'),
      },
      {
        path: 'restablecer',
        lazy: pantalla(() => import('../features/barbero/RestablecerPage'), 'RestablecerPage'),
      },
      // Login del cliente (código por mail o Google) y datos que pide antes de reservar.
      { path: 'ingresar', element: <IngresarClientePage /> },
      { path: 'completar-perfil', element: <CompletarPerfilPage /> },
      // Textos legales: públicos, sin sesión.
      { path: 'terminos', lazy: pantalla(() => import('../features/legales/TerminosPage'), 'TerminosPage') },
      {
        path: 'privacidad',
        lazy: pantalla(() => import('../features/legales/PrivacidadPage'), 'PrivacidadPage'),
      },
      {
        // Cliente: sesión y perfil completo (si no, a /ingresar o /completar-perfil y vuelve).
        element: <RequireCliente />,
        children: [
          { path: 'mis-turnos', element: <MisTurnosPage /> },
          { path: 'mi-cuenta', element: <MiCuentaPage /> },
          // Turno recién reservado.
          { path: ':slug/turno/:turnoId', element: <TurnoConfirmadoPage /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          // Alta de barbería: cualquier usuario logueado (todavía no es DUENO).
          {
            path: 'panel/crear-barberia',
            lazy: pantalla(() => import('../features/barbero/CrearBarberiaPage'), 'CrearBarberiaPage'),
          },
        ],
      },
      {
        path: 'panel',
        element: <RequireRol rol="DUENO" />,
        children: [
          {
            lazy: pantalla(() => import('../features/barbero/PanelLayout'), 'PanelLayout'),
            children: [
              {
                index: true,
                lazy: pantalla(() => import('../features/barbero/PanelInicioPage'), 'PanelInicioPage'),
              },
              {
                path: 'agenda',
                lazy: pantalla(() => import('../features/barbero/AgendaPage'), 'AgendaPage'),
              },
              {
                path: 'agenda/nuevo',
                lazy: pantalla(() => import('../features/barbero/CargarTurnoPage'), 'CargarTurnoPage'),
              },
              {
                path: 'agenda/sin-turno',
                lazy: pantalla(() => import('../features/barbero/LlegoSinTurnoPage'), 'LlegoSinTurnoPage'),
              },
              {
                path: 'clientes',
                lazy: pantalla(() => import('../features/barbero/ClientesPage'), 'ClientesPage'),
              },
              {
                path: 'clientes/:id',
                lazy: pantalla(() => import('../features/barbero/FichaClientePage'), 'FichaClientePage'),
              },
              {
                path: 'clientes/:id/historial',
                lazy: pantalla(
                  () => import('../features/barbero/HistorialClientePage'),
                  'HistorialClientePage',
                ),
              },
              {
                path: 'gastos',
                lazy: pantalla(() => import('../features/barbero/GastosPage'), 'GastosPage'),
              },
              {
                path: 'gastos/nuevo',
                lazy: pantalla(() => import('../features/barbero/NuevoGastoPage'), 'NuevoGastoPage'),
              },
              {
                path: 'estadisticas',
                lazy: pantalla(() => import('../features/barbero/EstadisticasPage'), 'EstadisticasPage'),
              },
              {
                path: 'configuracion',
                lazy: pantalla(() => import('../features/barbero/ConfiguracionPage'), 'ConfiguracionPage'),
              },
              {
                path: 'configuracion/datos',
                lazy: pantalla(() => import('../features/barbero/DatosBarberiaPage'), 'DatosBarberiaPage'),
              },
              {
                path: 'configuracion/reglas',
                lazy: pantalla(() => import('../features/barbero/ReglasReservaPage'), 'ReglasReservaPage'),
              },
              {
                path: 'configuracion/categorias-gasto',
                lazy: pantalla(
                  () => import('../features/barbero/CategoriasGastoPage'),
                  'CategoriasGastoPage',
                ),
              },
              {
                path: 'configuracion/proveedores',
                lazy: pantalla(() => import('../features/barbero/ProveedoresPage'), 'ProveedoresPage'),
              },
              {
                path: 'configuracion/proveedores/:id',
                lazy: pantalla(
                  () => import('../features/barbero/HistorialProveedorPage'),
                  'HistorialProveedorPage',
                ),
              },
              { path: 'plan', lazy: pantalla(() => import('../features/barbero/PlanPage'), 'PlanPage') },
              {
                path: 'plan/elegir',
                lazy: pantalla(() => import('../features/barbero/ElegirPlanPage'), 'ElegirPlanPage'),
              },
              {
                path: 'servicios',
                lazy: pantalla(() => import('../features/barbero/ServiciosPage'), 'ServiciosPage'),
              },
              {
                path: 'horarios',
                lazy: pantalla(() => import('../features/barbero/HorariosPage'), 'HorariosPage'),
              },
              {
                path: 'horarios/bloqueos',
                lazy: pantalla(() => import('../features/barbero/BloqueosPage'), 'BloqueosPage'),
              },
              {
                path: 'compartir',
                lazy: pantalla(() => import('../features/barbero/CompartirPage'), 'CompartirPage'),
              },
              {
                path: 'historia',
                lazy: pantalla(() => import('../features/barbero/HistoriaPage'), 'HistoriaPage'),
              },
            ],
          },
          // Recién creada la barbería, sin la barra del panel (diseño AB2).
          {
            path: 'barberia-creada',
            lazy: pantalla(() => import('../features/barbero/BarberiaCreadaPage'), 'BarberiaCreadaPage'),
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
            // Pantalla de prueba del login (datos de /me y "Probar refresh").
            {
              path: 'dev/entrar',
              lazy: () => import('../auth/EntrarPage').then((m) => ({ Component: m.EntrarPage })),
            },
          ]
        : []),
      { path: ':slug', element: <BarberiaPage /> },
      // Reserva sin cuenta: el login se pide recién al confirmar (useIrAIngresar) y vuelve con lo elegido en la query.
      { path: ':slug/reservar', element: <ReservarPage /> },
      { path: '*', element: <NoEncontradoPage /> },
    ],
  },
]

export const router = createBrowserRouter(rutas)
