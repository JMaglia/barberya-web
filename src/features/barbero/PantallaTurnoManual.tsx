import { useSearchParams } from 'react-router'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { Spinner } from '../../components/ui'
import { partesEnZona } from '../../lib/fechasEnZona'
import { esFecha, esHora } from './agenda'
import { AsistenteTurno, type ModoTurno } from './AsistenteTurno'
import { idDeRuta } from './clientes'
import { useBarberia, useFichaCliente, useHorarios } from './consultas'
import { PantallaPanel } from './PantallaPanel'

const TEXTOS: Record<ModoTurno, { titulo: string; bajada: string }> = {
  cargar: { titulo: 'Cargar turno', bajada: 'Para un cliente que te pidió turno' },
  sinTurno: { titulo: 'Llegó sin turno', bajada: 'Anotá a quien estás atendiendo ahora' },
}

/**
 * Encabezado y datos de la barbería de "Cargar turno" y "Llegó sin turno". `?dia` es el día de la agenda y `?hora`,
 * la del hueco libre que se tocó; `?cliente`, la ficha ya elegida (desde "Reservar turno" de la ficha). Si esa ficha no carga, se elige el cliente como siempre.
 */
export function PantallaTurnoManual({ modo }: { modo: ModoTurno }) {
  const barberia = useBarberia()
  // Mis horarios solo sirven para los chips: si no llegan, queda "Otra hora".
  const horarios = useHorarios()
  const [params] = useSearchParams()
  const parametroDia = params.get('dia')
  const parametroHora = params.get('hora')
  const clienteId = idDeRuta(params.get('cliente'))
  const ficha = useFichaCliente(clienteId)
  const { titulo, bajada } = TEXTOS[modo]

  const volverA =
    clienteId !== null
      ? `/panel/clientes/${clienteId}`
      : esFecha(parametroDia)
        ? `/panel/agenda?dia=${parametroDia}`
        : '/panel/agenda'

  return (
    <PantallaPanel titulo={titulo} bajada={bajada} volverA={volverA}>
      {barberia.isPending || (clienteId !== null && ficha.isPending) ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : barberia.isError ? (
        <ErrorDeCarga error={barberia.error} onReintentar={() => void barberia.refetch()} />
      ) : (
        <AsistenteTurno
          modo={modo}
          barberia={barberia.data}
          franjas={horarios.data ?? []}
          diaInicial={
            esFecha(parametroDia) ? parametroDia : partesEnZona(new Date(), barberia.data.zonaHoraria).fecha
          }
          horaInicial={esFecha(parametroDia) && esHora(parametroHora) ? parametroHora : ''}
          clienteInicial={
            ficha.data
              ? { id: ficha.data.id, nombre: ficha.data.nombre, telefono: ficha.data.telefono }
              : null
          }
        />
      )}
    </PantallaPanel>
  )
}
