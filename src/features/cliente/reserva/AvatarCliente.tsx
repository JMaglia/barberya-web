import { Link } from 'react-router'
import { useAuth } from '../../../auth/useAuth'
import { Avatar } from '../../../components/ui'

type AvatarClienteProps = {
  /** Por defecto, a sus turnos. En Mis turnos lleva a Mi cuenta. */
  to?: string
  label?: string
}

/** Si hay sesión, las iniciales del usuario arriba a la derecha, con un link. Si no, nada. */
export function AvatarCliente({ to = '/mis-turnos', label = 'Mis turnos' }: AvatarClienteProps) {
  const { autenticado, usuario } = useAuth()
  if (!autenticado || !usuario) return null
  return (
    <Link
      to={to}
      aria-label={label}
      className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
    >
      <Avatar name={usuario.nombre ?? usuario.email} size="sm" />
    </Link>
  )
}
