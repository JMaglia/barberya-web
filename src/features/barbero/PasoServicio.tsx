import { Scissors } from 'lucide-react'
import { Controller, useFormContext } from 'react-hook-form'
import { Link } from 'react-router'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import {
  buttonClassName,
  EmptyState,
  ICON_PROPS,
  Label,
  SelectableCard,
  SelectableCardGroup,
  Spinner,
} from '../../components/ui'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { useServicios } from './consultas'
import type { TurnoManualFormulario } from './esquemas'
import { serviciosActivos } from './turnoManual'

/** Paso 2: el servicio (de él salen la duración y el precio). */
export function PasoServicio({ titulo }: { titulo: string }) {
  const { control } = useFormContext<TurnoManualFormulario>()
  const servicios = useServicios()

  if (servicios.isPending) {
    return (
      <div className="flex justify-center py-10">
        <Spinner size={28} />
      </div>
    )
  }
  if (servicios.isError) {
    return <ErrorDeCarga error={servicios.error} onReintentar={() => void servicios.refetch()} />
  }
  const activos = serviciosActivos(servicios.data)
  if (activos.length === 0) {
    return (
      <EmptyState
        icon={<Scissors {...ICON_PROPS} aria-hidden />}
        title="No tenés servicios activos"
        text="Cargá o reactivá un servicio para poder anotar turnos."
        action={
          <Link to="/panel/servicios" className={buttonClassName('secondary')}>
            Ir a Mis servicios
          </Link>
        }
      />
    )
  }

  return (
    <Controller
      control={control}
      name="servicioId"
      render={({ field, fieldState }) => (
        <div className="flex flex-col gap-3">
          <Label as="h2">{titulo}</Label>
          <SelectableCardGroup
            label={titulo}
            value={field.value === null ? null : String(field.value)}
            onChange={(valor) => field.onChange(Number(valor))}
          >
            {activos.map((servicio) => (
              <SelectableCard
                key={servicio.id}
                value={String(servicio.id)}
                title={servicio.nombre}
                subtitle={`${servicio.duracionMin} min · ${formatoPrecio(servicio.precio)}`}
              />
            ))}
          </SelectableCardGroup>
          <AvisoError>{fieldState.error?.message}</AvisoError>
        </div>
      )}
    />
  )
}
