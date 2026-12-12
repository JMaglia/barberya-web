import { Check } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { BarberiaResponse, GastoResponse } from '../../api/types'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { PantallaAcceso } from '../../components/compartidos/PantallaAcceso'
import { Button, buttonClassName, Card, ICON_PROPS, Spinner } from '../../components/ui'
import { partesEnZona } from '../../lib/fechasEnZona'
import { useBarberia } from './consultas'
import { DatosGasto } from './DatosGasto'
import { FormularioGasto } from './FormularioGasto'
import { RUTA_GASTOS, textoRegistrado } from './gastos'
import { PantallaPanel } from './PantallaPanel'

/** Nuevo gasto (diseño D2b) y, al guardarlo, "Gasto registrado" (D3) en la misma ruta. */
export function NuevoGastoPage() {
  const barberia = useBarberia()

  if (barberia.isSuccess) return <NuevoGasto barberia={barberia.data} />

  return (
    <PantallaPanel titulo="Nuevo gasto" bajada="Registrá un gasto de la barbería" volverA={RUTA_GASTOS}>
      {barberia.isError ? (
        <ErrorDeCarga error={barberia.error} onReintentar={() => void barberia.refetch()} />
      ) : (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      )}
    </PantallaPanel>
  )
}

function NuevoGasto({ barberia }: { barberia: BarberiaResponse }) {
  const hoy = partesEnZona(new Date(), barberia.zonaHoraria).fecha
  // Lo que se acaba de registrar (la respuesta del POST), para la pantalla D3.
  const [registrado, setRegistrado] = useState<GastoResponse | null>(null)
  // Cambia con "Registrar otro gasto": el formulario vuelve a arrancar limpio.
  const [intento, setIntento] = useState(0)

  if (registrado) {
    return (
      <PantallaAcceso
        titulo="Gasto registrado"
        bajada={textoRegistrado(registrado.fecha, hoy)}
        encabezado={
          <span className="inline-flex size-[52px] items-center justify-center rounded-full bg-disponible-bg text-disponible">
            <Check {...ICON_PROPS} size={28} aria-hidden />
          </span>
        }
      >
        <Card>
          <DatosGasto gasto={registrado} />
        </Card>
        <div className="flex flex-col gap-3">
          <Button
            fullWidth
            onClick={() => {
              setRegistrado(null)
              setIntento((n) => n + 1)
            }}
          >
            Registrar otro gasto
          </Button>
          <Link to={RUTA_GASTOS} className={buttonClassName('secondary', true)}>
            Volver a mis gastos
          </Link>
        </div>
      </PantallaAcceso>
    )
  }

  return (
    <PantallaPanel titulo="Nuevo gasto" bajada="Registrá un gasto de la barbería" volverA={RUTA_GASTOS}>
      <FormularioGasto key={intento} gasto={null} hoy={hoy} onGuardado={setRegistrado} />
    </PantallaPanel>
  )
}
