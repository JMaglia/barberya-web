import { Link } from 'react-router'
import { buttonClassName } from '../components/ui'
import { Placeholder } from './Placeholder'

export function NoEncontradoPage() {
  return (
    <Placeholder titulo="No encontramos esta página">
      <Link to="/" className={buttonClassName('secondary')}>
        Volver al inicio
      </Link>
    </Placeholder>
  )
}
