import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../auth/useAuth'

/** Cierra la sesión y vuelve al inicio (Ajustes y el menú del panel). */
export function useCerrarSesion() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [saliendo, setSaliendo] = useState(false)

  async function cerrarSesion() {
    setSaliendo(true)
    await logout()
    navigate('/', { replace: true })
  }

  return { cerrarSesion, saliendo }
}
