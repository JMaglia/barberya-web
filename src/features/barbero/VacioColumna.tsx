import { Link } from 'react-router'
import { buttonClassName } from '../../components/ui'

type VacioColumnaProps = { titulo: string; texto: string; boton: { texto: string; ruta: string } }

/** Una columna de Mis gastos sin gastos (compu). Sin tarjeta propia: ya está adentro de la de la columna. */
export function VacioColumna({ titulo, texto, boton }: VacioColumnaProps) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <h3 className="text-lg font-bold">{titulo}</h3>
      <p className="text-texto-suave">{texto}</p>
      <Link to={boton.ruta} className={buttonClassName('secondary')}>
        {boton.texto}
      </Link>
    </div>
  )
}
