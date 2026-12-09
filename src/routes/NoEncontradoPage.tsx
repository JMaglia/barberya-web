import { Link } from 'react-router'
import { Placeholder } from './Placeholder'

export function NoEncontradoPage() {
  return (
    <Placeholder titulo="No encontramos esta página">
      <Link to="/" className="text-acento underline">
        Volver al inicio
      </Link>
    </Placeholder>
  )
}
