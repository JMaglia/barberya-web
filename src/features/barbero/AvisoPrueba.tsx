import { Hourglass } from 'lucide-react'
import { Link } from 'react-router'
import { Card, cx, ICON_PROPS } from '../../components/ui'
import { linkTexto } from '../../lib/estilos'
import { useSuscripcion } from './consultas'
import { mostrarAvisoPrueba, RUTA_PLAN, textoDiasPrueba } from './suscripcion'

/** Aviso de Inicio cuando quedan pocos días de prueba. Mientras carga o si falla no muestra nada. */
export function AvisoPrueba({ className }: { className?: string }) {
  const suscripcion = useSuscripcion()
  if (!suscripcion.data || !mostrarAvisoPrueba(suscripcion.data)) return null
  return (
    <Card padding="sm" role="status" className={cx('flex items-center gap-3', className)}>
      <Hourglass {...ICON_PROPS} aria-hidden className="shrink-0" />
      <p className="min-w-0 flex-1 font-medium">{textoDiasPrueba(suscripcion.data.diasRestantes)}</p>
      <Link to={RUTA_PLAN} className={cx(linkTexto, 'shrink-0 text-detalle')}>
        Ver plan
      </Link>
    </Card>
  )
}
