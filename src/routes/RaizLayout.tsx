import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { setManejadorSuscripcionVencida } from '../api/client'
import { RUTA_CREAR_BARBERIA } from '../features/barbero/rutaSegunRol'
import { EncabezadoCliente } from '../features/cliente/EncabezadoCliente'
import { TijeraDeFondo } from '../features/cliente/TijeraDeFondo'

export function RaizLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  // 402 SUSCRIPCION_VENCIDA en cualquier pedido → pantalla del plan.
  useEffect(() => {
    setManejadorSuscripcionVencida(() => navigate('/panel/plan'))
    return () => setManejadorSuscripcionVencida(null)
  }, [navigate])

  const enAlta = pathname === RUTA_CREAR_BARBERIA
  // El panel tiene su propio encabezado (PanelLayout).
  if (/^\/panel(\/|$)/.test(pathname) && !enAlta) {
    return (
      <div className="min-h-dvh text-texto">
        <main>
          <Outlet />
        </main>
      </div>
    )
  }

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip text-texto">
      {!enAlta && <TijeraDeFondo enCelular={/^\/mis-turnos\/?$/.test(pathname)} />}
      <EncabezadoCliente />
      {/* Ocupa el alto que queda, para que las pantallas (AppShell variant="page") peguen su botón abajo. */}
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  )
}
