import { Check, X } from 'lucide-react'
import { Link } from 'react-router'
import type { FuncionPlan, PlanResponse } from '../../api/types'
import { buttonClassName, Caption, Card, Chip, cx, ICON_PROPS } from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { frasePlan, rutaElegirPlan, textosFunciones } from './suscripcion'

type TarjetaPlanComparadaProps = {
  plan: PlanResponse
  /** Lo que traen otros planes y este no. */
  noIncluye: FuncionPlan[]
  /** Solo en el plan del barbero: su estado y, si corresponde, cuándo vence. */
  actual?: { estado: string; enPrueba: boolean; fecha: string | null }
}

/** Un plan en Mi plan, para comparar: lo que incluye, lo que no y el botón para elegirlo. */
export function TarjetaPlanComparada({ plan, noIncluye, actual }: TarjetaPlanComparadaProps) {
  const frase = frasePlan(plan.codigo)
  return (
    <Card
      padding="lg"
      role="group"
      aria-label={`Plan ${plan.nombre}`}
      className={cx('relative flex flex-col gap-4', actual && 'border-2! border-oro!')}
    >
      {actual && (
        <Chip variant="oro" size="sm" className="absolute -top-3 left-6 tracking-wider uppercase">
          Tu plan
        </Chip>
      )}
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-titulo text-titulo font-bold">{plan.nombre}</h2>
        {actual && (
          <Chip variant={actual.enPrueba ? 'neutro' : 'disponible'} className="shrink-0">
            {actual.estado}
          </Chip>
        )}
      </div>
      <p>
        <span className="font-titulo text-xl font-bold">{formatoPrecio(plan.precioMensual)}</span>
        <span className="text-apagado"> / mes</span>
      </p>
      {frase && <p className="text-texto-suave">{frase}</p>}
      {actual?.fecha && <Caption>{actual.fecha}</Caption>}
      <ul aria-label={`Funciones del plan ${plan.nombre}`} className="flex flex-col gap-2">
        {textosFunciones(plan.funciones).map((texto) => (
          <li key={texto} className="flex items-center gap-2">
            <Check {...ICON_PROPS} size={18} aria-hidden className="shrink-0" />
            {texto}
          </li>
        ))}
        {textosFunciones(noIncluye).map((texto) => (
          <li key={texto} className="flex items-center gap-2 text-apagado">
            <X {...ICON_PROPS} size={18} aria-hidden className="shrink-0" />
            <span>
              <span className="sr-only">No incluye: </span>
              {texto}
            </span>
          </li>
        ))}
      </ul>
      <Link
        to={rutaElegirPlan(plan.codigo)}
        className={buttonClassName(actual ? 'primary' : 'secondary', true, 'mt-auto')}
      >
        Elegir plan {plan.nombre}
      </Link>
    </Card>
  )
}
