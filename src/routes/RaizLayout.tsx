import { useEffect } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { setManejadorSuscripcionVencida } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { RUTA_CREAR_BARBERIA } from '../features/barbero/rutaSegunRol'

export function RaizLayout() {
  const navigate = useNavigate()
  const { autenticado, rol } = useAuth()
  const { pathname } = useLocation()
  // El panel tiene su propio encabezado (PanelLayout).
  const enPanel = /^\/panel(\/|$)/.test(pathname) && pathname !== RUTA_CREAR_BARBERIA
  // Mis turnos también (EncabezadoMisTurnos).
  const conEncabezadoPropio = enPanel || /^\/mis-turnos\/?$/.test(pathname)

  // 402 SUSCRIPCION_VENCIDA en cualquier pedido → pantalla del plan.
  useEffect(() => {
    setManejadorSuscripcionVencida(() => navigate('/panel/plan'))
    return () => setManejadorSuscripcionVencida(null)
  }, [navigate])

  return (
    <div className="min-h-dvh text-texto">
      {!conEncabezadoPropio && (
        <nav className="flex items-center gap-4 border-b border-borde px-5 py-3 text-sm font-medium text-apagado">
          <Link to="/" className="font-titulo text-base font-bold text-texto">
            BarberYA
          </Link>
          <Link to="/mis-turnos">Mis turnos</Link>
          {rol === 'DUENO' && <Link to="/panel">Panel</Link>}
          {/* El cliente (sin rol) ve su cuenta; el barbero, la pantalla de sesión. */}
          <Link to={autenticado && rol === null ? '/mi-cuenta' : '/entrar'} className="ml-auto">
            {autenticado ? 'Mi sesión' : 'Entrar'}
          </Link>
        </nav>
      )}
      <main>
        <Outlet />
      </main>
    </div>
  )
}
