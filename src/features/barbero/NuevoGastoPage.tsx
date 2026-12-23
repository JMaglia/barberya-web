import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import type { BarberiaResponse, GastoResponse } from '../../api/types'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { PantallaAcceso } from '../../components/compartidos/PantallaAcceso'
import { Button, buttonClassName, Card, Spinner, useToast } from '../../components/ui'
import { esPlanInsuficiente } from '../../lib/errores'
import { partesEnZona } from '../../lib/fechasEnZona'
import { AvisoPlanPro } from './AvisoPlanPro'
import { useBarberia, useCategoriasGasto } from './consultas'
import { DatosGasto } from './DatosGasto'
import { FormularioGasto } from './FormularioGasto'
import { FormularioGastoFijo } from './FormularioGastoFijo'
import { RUTA_GASTOS, textoRegistrado } from './gastos'
import { RUTA_GASTOS_FIJOS } from './gastosFijos'
import { IconoCheck, IconoChevronIzquierda, IconoMasCirculo } from './iconos'
import { PantallaPanel } from './PantallaPanel'
import { PestanaTarjeta } from './PestanaTarjeta'

/**
 * Nuevo gasto (diseño D2b), con las pestañas "Gasto diario" y "Gasto fijo" (`?tipo=fijo`). El diario, al guardarlo,
 * muestra "Gasto registrado" (D3) en la misma ruta; el fijo vuelve a la pestaña de fijos de Mis gastos.
 */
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
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const esFijo = params.get('tipo') === 'fijo'
  const hoy = partesEnZona(new Date(), barberia.zonaHoraria).fecha
  // Lo que se acaba de registrar (la respuesta del POST), para la pantalla D3.
  const [registrado, setRegistrado] = useState<GastoResponse | null>(null)
  // Cambia con "Registrar otro gasto": el formulario vuelve a arrancar limpio.
  const [intento, setIntento] = useState(0)
  // La misma consulta que usa el formulario diario: acá avisa también en el fijo, que no pide nada al abrir.
  const categorias = useCategoriasGasto()

  if (registrado) {
    return (
      <PantallaAcceso
        titulo="Gasto registrado"
        bajada={textoRegistrado(registrado.fecha, hoy)}
        encabezado={
          <span className="mb-2 inline-flex size-[88px] items-center justify-center self-center rounded-full bg-disponible-bg text-disponible">
            <IconoCheck size={44} strokeWidth={2.2} />
          </span>
        }
      >
        <Card>
          <DatosGasto gasto={registrado} />
        </Card>
        <div className="flex flex-col gap-3">
          <Button
            fullWidth
            iconLeft={<IconoMasCirculo />}
            onClick={() => {
              setRegistrado(null)
              setIntento((n) => n + 1)
            }}
          >
            Registrar otro gasto
          </Button>
          <Link to={RUTA_GASTOS} className={buttonClassName('secondary', true)}>
            <IconoChevronIzquierda />
            Volver a mis gastos
          </Link>
        </div>
      </PantallaAcceso>
    )
  }

  if (esPlanInsuficiente(categorias.error)) {
    return (
      <PantallaPanel titulo="Nuevo gasto" bajada="Registrá un gasto de la barbería" volverA={RUTA_GASTOS}>
        <AvisoPlanPro />
      </PantallaPanel>
    )
  }

  return (
    <PantallaPanel titulo="Nuevo gasto" bajada="Registrá un gasto de la barbería" volverA={RUTA_GASTOS}>
      <div role="tablist" aria-label="Tipo de gasto" className="grid grid-cols-2 gap-3">
        <PestanaTarjeta
          seleccionada={!esFijo}
          titulo="Gasto diario"
          bajada="Insumos, herramientas"
          onElegir={() => setParams({}, { replace: true })}
        />
        <PestanaTarjeta
          seleccionada={esFijo}
          titulo="Gasto fijo"
          bajada="Se repite todos los meses"
          onElegir={() => setParams({ tipo: 'fijo' }, { replace: true })}
        />
      </div>
      <div role="tabpanel" aria-label={esFijo ? 'Gasto fijo' : 'Gasto diario'}>
        {esFijo ? (
          <FormularioGastoFijo
            fijo={null}
            onGuardado={(fijo) => {
              toast({ tipo: 'exito', mensaje: `Agregamos ${fijo.concepto} a tus gastos fijos` })
              navigate(RUTA_GASTOS_FIJOS)
            }}
          />
        ) : (
          <FormularioGasto key={intento} gasto={null} hoy={hoy} onGuardado={setRegistrado} />
        )}
      </div>
    </PantallaPanel>
  )
}
