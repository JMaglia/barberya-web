import { createBrowserRouter, type RouteObject } from 'react-router'
import { RequireAuth } from '../auth/RequireAuth'
import { RequireCliente } from '../auth/RequireCliente'
import { RequireRol } from '../auth/RequireRol'
import { AgendaPage } from '../features/barbero/AgendaPage'
import { BarberiaCreadaPage } from '../features/barbero/BarberiaCreadaPage'
import { BloqueosPage } from '../features/barbero/BloqueosPage'
import { CargarTurnoPage } from '../features/barbero/CargarTurnoPage'
import { CategoriasGastoPage } from '../features/barbero/CategoriasGastoPage'
import { ClientesPage } from '../features/barbero/ClientesPage'
import { CompartirPage } from '../features/barbero/CompartirPage'
import { ConfiguracionPage } from '../features/barbero/ConfiguracionPage'
import { CrearBarberiaPage } from '../features/barbero/CrearBarberiaPage'
import { DatosBarberiaPage } from '../features/barbero/DatosBarberiaPage'
import { ElegirPlanPage } from '../features/barbero/ElegirPlanPage'
import { EstadisticasPage } from '../features/barbero/EstadisticasPage'
import { FichaClientePage } from '../features/barbero/FichaClientePage'
import { GastosPage } from '../features/barbero/GastosPage'
import { HistorialClientePage } from '../features/barbero/HistorialClientePage'
import { HistorialProveedorPage } from '../features/barbero/HistorialProveedorPage'
import { HorariosPage } from '../features/barbero/HorariosPage'
import { IngresarPage } from '../features/barbero/IngresarPage'
import { LlegoSinTurnoPage } from '../features/barbero/LlegoSinTurnoPage'
import { NuevoGastoPage } from '../features/barbero/NuevoGastoPage'
import { PanelInicioPage } from '../features/barbero/PanelInicioPage'
import { PanelLayout } from '../features/barbero/PanelLayout'
import { PlanPage } from '../features/barbero/PlanPage'
import { ProveedoresPage } from '../features/barbero/ProveedoresPage'
import { RecuperarPage } from '../features/barbero/RecuperarPage'
import { ReglasReservaPage } from '../features/barbero/ReglasReservaPage'
import { RegistroPage } from '../features/barbero/RegistroPage'
import { RestablecerPage } from '../features/barbero/RestablecerPage'
import { ServiciosPage } from '../features/barbero/ServiciosPage'
import { CompletarPerfilPage } from '../features/cliente/auth/CompletarPerfilPage'
import { IngresarClientePage } from '../features/cliente/auth/IngresarClientePage'
import { BarberiaPage } from '../features/cliente/BarberiaPage'
import { InicioPage } from '../features/cliente/InicioPage'
import { MiCuentaPage } from '../features/cliente/cuenta/MiCuentaPage'
import { MisTurnosPage } from '../features/cliente/MisTurnosPage'
import { ReservarPage } from '../features/cliente/reserva/ReservarPage'
import { TurnoConfirmadoPage } from '../features/cliente/reserva/TurnoConfirmadoPage'
import { NoEncontradoPage } from './NoEncontradoPage'
import { RaizLayout } from './RaizLayout'

// Las rutas estáticas le ganan a /:slug. Los slugs reservados sin pantalla (ej. /precios) los filtra BarberiaPage.
export const rutas: RouteObject[] = [
  {
    element: <RaizLayout />,
    children: [
      { index: true, element: <InicioPage /> },
      { path: 'entrar', element: <IngresarPage /> },
      { path: 'registro', element: <RegistroPage /> },
      { path: 'recuperar', element: <RecuperarPage /> },
      { path: 'restablecer', element: <RestablecerPage /> },
      // Login del cliente (código por mail o Google) y datos que pide antes de reservar.
      { path: 'ingresar', element: <IngresarClientePage /> },
      { path: 'completar-perfil', element: <CompletarPerfilPage /> },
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
          { path: 'panel/crear-barberia', element: <CrearBarberiaPage /> },
        ],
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
              { path: 'agenda/nuevo', element: <CargarTurnoPage /> },
              { path: 'agenda/sin-turno', element: <LlegoSinTurnoPage /> },
              { path: 'clientes', element: <ClientesPage /> },
              { path: 'clientes/:id', element: <FichaClientePage /> },
              { path: 'clientes/:id/historial', element: <HistorialClientePage /> },
              { path: 'gastos', element: <GastosPage /> },
              { path: 'gastos/nuevo', element: <NuevoGastoPage /> },
              { path: 'estadisticas', element: <EstadisticasPage /> },
              { path: 'configuracion', element: <ConfiguracionPage /> },
              { path: 'configuracion/datos', element: <DatosBarberiaPage /> },
              { path: 'configuracion/reglas', element: <ReglasReservaPage /> },
              { path: 'configuracion/categorias-gasto', element: <CategoriasGastoPage /> },
              { path: 'configuracion/proveedores', element: <ProveedoresPage /> },
              { path: 'configuracion/proveedores/:id', element: <HistorialProveedorPage /> },
              { path: 'plan', element: <PlanPage /> },
              { path: 'plan/elegir', element: <ElegirPlanPage /> },
              { path: 'servicios', element: <ServiciosPage /> },
              { path: 'horarios', element: <HorariosPage /> },
              { path: 'horarios/bloqueos', element: <BloqueosPage /> },
              { path: 'compartir', element: <CompartirPage /> },
            ],
          },
          // Recién creada la barbería, sin la barra del panel (diseño AB2).
          { path: 'barberia-creada', element: <BarberiaCreadaPage /> },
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
