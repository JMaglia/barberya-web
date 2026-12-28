import { Link } from 'react-router'
import { buttonClassName, cx } from '../../components/ui'
import { IconoNuevoTurno, IconoTijeras } from './iconos'

/** En compu dejan de ocupar todo el ancho. */
const enCompu = 'lg:min-h-11! lg:w-auto lg:px-5! lg:whitespace-nowrap'

/** "Llegó sin turno" y "Nuevo turno": abajo en el celular; en compu, cada pantalla los ubica arriba a la derecha. */
export function BotonesTurno({ dia, className }: { dia?: string; className?: string }) {
  return (
    <div className={cx('grid grid-cols-2 gap-2 lg:flex lg:items-center', className)}>
      <Link
        to="/panel/agenda/sin-turno"
        className={buttonClassName('secondary', true, cx('min-h-14! px-3!', enCompu))}
      >
        <IconoTijeras className="shrink-0" />
        Llegó sin turno
      </Link>
      <Link
        to={dia ? `/panel/agenda/nuevo?dia=${dia}` : '/panel/agenda/nuevo'}
        className={buttonClassName('primary', true, cx('min-h-14! px-3! text-[15px]!', enCompu))}
      >
        <IconoNuevoTurno className="shrink-0" />
        Nuevo turno
      </Link>
    </div>
  )
}
