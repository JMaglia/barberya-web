import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarOff, Plus, Trash2 } from 'lucide-react'
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
} from 'react-hook-form'
import { Link } from 'react-router'
import { esApiError } from '../../api/errors'
import type { FranjaHoraria } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { Button, Card, ICON_PROPS, Spinner, Switch, TextField, useToast } from '../../components/ui'
import { useEsCompu } from '../../lib/compu'
import { claseFila } from '../../lib/estilos'
import { capitalizar } from '../../lib/texto'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { useGuardarHorarios, useHorarios } from './consultas'
import { ContenidoFila } from './ContenidoFila'
import { semanaEsquema } from './esquemas'
import {
  aplanarSemana,
  DIAS_SEMANA,
  FRANJA_POR_DEFECTO,
  MAX_FRANJAS_POR_DIA,
  semanaDesdeFranjas,
  ubicarErroresApi,
  type SemanaFormulario,
} from './horarios'
import { PantallaPanel } from './PantallaPanel'
import { SemanaCompu } from './SemanaCompu'

/**
 * Mis horarios (diseño D6): la semana de lunes a domingo, con turno partido, y el acceso a los bloqueos. En compu, la
 * misma semana se edita en filas (SemanaCompu).
 */
export function HorariosPage() {
  const horarios = useHorarios()
  return (
    <PantallaPanel
      titulo="Mis horarios"
      bajada="Cuándo te pueden reservar"
      volverA="/panel/configuracion"
      ancho="ancho"
    >
      {horarios.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : horarios.isError ? (
        <ErrorDeCarga error={horarios.error} onReintentar={() => void horarios.refetch()} />
      ) : (
        <FormularioHorarios franjas={horarios.data} />
      )}

      <Card padding="none">
        <Link to="/panel/horarios/bloqueos" aria-label="Bloquear días" className={claseFila}>
          <ContenidoFila
            icono={CalendarOff}
            texto="Bloquear días"
            bajada="Vacaciones, francos o un rato libre"
          />
        </Link>
      </Card>
    </PantallaPanel>
  )
}

function FormularioHorarios({ franjas }: { franjas: FranjaHoraria[] }) {
  const { toast } = useToast()
  const espera = useEsperaReintento()
  const guardar = useGuardarHorarios()
  const enCompu = useEsCompu()

  const formulario = useForm<SemanaFormulario>({
    resolver: zodResolver(semanaEsquema),
    defaultValues: semanaDesdeFranjas(franjas),
  })
  const {
    control,
    register,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors },
  } = formulario

  async function enviar(semana: SemanaFormulario) {
    const { franjas: body, ubicaciones } = aplanarSemana(semana)
    try {
      const guardadas = await guardar.mutateAsync(body)
      reset(semanaDesdeFranjas(guardadas))
      toast({ tipo: 'exito', mensaje: 'Guardamos tus horarios' })
    } catch (e) {
      if (!esApiError(e)) throw e
      espera.iniciar(e)
      // El backend marca la franja por su posición en el body: la volvemos a ubicar en el día que corresponde.
      const { ubicados } = ubicarErroresApi(e.errores, ubicaciones)
      for (const { ruta, mensaje } of ubicados) setError(ruta, { message: mensaje })
      if (ubicados.length === 0) setError('root', { message: e.detail })
    }
  }

  const aviso = <AvisoError>{errors.root?.message}</AvisoError>

  if (enCompu) {
    return (
      <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
        <SemanaCompu
          formulario={formulario}
          aviso={aviso}
          botonGuardar={
            <Button type="submit" loading={guardar.isPending} disabled={espera.esperando}>
              {espera.esperando ? `Probá de nuevo en ${espera.texto}` : 'Guardar cambios'}
            </Button>
          }
        />
      </form>
    )
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
      <Card padding="none">
        <ul className="divide-y divide-borde">
          {DIAS_SEMANA.map((dia, indice) => (
            <DiaHorario
              key={dia.diaSemana}
              indice={indice}
              nombre={dia.nombre}
              control={control}
              register={register}
              setValue={setValue}
              errors={errors}
            />
          ))}
        </ul>
      </Card>

      {aviso}
      <Button type="submit" fullWidth loading={guardar.isPending} disabled={espera.esperando}>
        {espera.esperando ? `Probá de nuevo en ${espera.texto}` : 'Guardar horarios'}
      </Button>
    </form>
  )
}

type DiaHorarioProps = {
  indice: number
  nombre: string
  control: Control<SemanaFormulario>
  register: UseFormRegister<SemanaFormulario>
  setValue: UseFormSetValue<SemanaFormulario>
  errors: FieldErrors<SemanaFormulario>
}

/** Un día: el Switch abierto/cerrado y, si está abierto, sus franjas. */
function DiaHorario({ indice, nombre, control, register, setValue, errors }: DiaHorarioProps) {
  const { fields, append, remove } = useFieldArray({ control, name: `dias.${indice}.franjas` })
  const abierto = useWatch({ control, name: `dias.${indice}.abierto` })
  const Nombre = capitalizar(nombre)
  const erroresDia = errors.dias?.[indice]?.franjas

  function quitar(k: number) {
    remove(k)
    // Sin franjas, el día queda cerrado.
    if (fields.length === 1) setValue(`dias.${indice}.abierto`, false)
  }

  return (
    <li role="group" aria-label={Nombre} className="flex flex-col gap-3 px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <Controller
          control={control}
          name={`dias.${indice}.abierto`}
          render={({ field }) => (
            <Switch
              label={Nombre}
              aria-label={`Abrir ${nombre}`}
              checked={field.value}
              onCheckedChange={(nuevo) => {
                field.onChange(nuevo)
                if (nuevo && fields.length === 0) append({ ...FRANJA_POR_DEFECTO })
              }}
            />
          )}
        />
        {!abierto && <span className="text-detalle">Cerrado</span>}
      </div>

      {abierto && (
        <div className="flex flex-col gap-3">
          {fields.map((field, k) => {
            const error = erroresDia?.[k]
            const mensajeFranja = error?.message
            return (
              <div key={field.id} className="flex flex-col gap-1">
                <div className="flex items-end gap-2">
                  <TextField
                    label="Desde"
                    type="time"
                    step={300}
                    className="flex-1"
                    error={error?.horaInicio?.message}
                    {...register(`dias.${indice}.franjas.${k}.horaInicio`)}
                  />
                  <TextField
                    label="Hasta"
                    type="time"
                    step={300}
                    className="flex-1"
                    error={error?.horaFin?.message}
                    {...register(`dias.${indice}.franjas.${k}.horaFin`)}
                  />
                  <Button
                    variant="ghost"
                    aria-label={`Quitar franja ${k + 1} del ${nombre}`}
                    onClick={() => quitar(k)}
                    className="mb-1 shrink-0 px-3"
                  >
                    <Trash2 {...ICON_PROPS} aria-hidden />
                  </Button>
                </div>
                {mensajeFranja && <p className="text-[13px] font-medium text-aviso">{mensajeFranja}</p>}
              </div>
            )
          })}
          {fields.length < MAX_FRANJAS_POR_DIA && (
            <Button
              variant="ghost"
              iconLeft={<Plus {...ICON_PROPS} aria-hidden />}
              onClick={() => append({ horaInicio: '', horaFin: '' })}
              className="self-start"
              aria-label={`Agregar franja al ${nombre}`}
            >
              Agregar franja
            </Button>
          )}
        </div>
      )}
    </li>
  )
}
