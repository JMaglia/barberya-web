import { useEffect } from 'react'
import { Link, Outlet, useNavigate } from 'react-router'
import { setManejadorSuscripcionVencida } from '../api/client'
import { useAuth } from '../auth/useAuth'

export function RaizLayout() {
  const navigate = useNavigate()
  const { autenticado, rol } = useAuth()

  // 402 SUSCRIPCION_VENCIDA en cualquier pedido → pantalla del plan.
  useEffect(() => {
    setManejadorSuscripcionVencida(() => navigate('/panel/plan'))
    return () => setManejadorSuscripcionVencida(null)
  }, [navigate])

  return (
    <div className="min-h-dvh bg-fondo text-texto">
      <nav className="flex gap-4 border-b border-superficie px-6 py-3 text-sm">
        <Link to="/" className="font-semibold text-acento">
          BarberYA
        </Link>
        <Link to="/mis-turnos">Mis turnos</Link>
        {rol === 'DUENO' && <Link to="/panel">Panel</Link>}
        <Link to="/entrar" className="ml-auto">
          {autenticado ? 'Mi sesión' : 'Entrar'}
        </Link>
      </nav>
      <main>
        <Outlet />
      </main>
    </div>
  )
}
