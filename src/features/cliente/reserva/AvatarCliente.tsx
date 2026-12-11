import { Link } from 'react-router'
import { useAuth } from '../../../auth/useAuth'
import { Avatar } from '../../../components/ui'

/** Si hay sesión, las iniciales del usuario arriba a la derecha, con link a sus turnos. Si no, nada. */
export function AvatarCliente() {
  const { autenticado, usuario } = useAuth()
  if (!autenticado || !usuario) return null
  return (
    <Link
      to="/mis-turnos"
      aria-label="Mis turnos"
      className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
    >
      <Avatar name={usuario.nombre ?? usuario.email} size="sm" />
    </Link>
  )
}
