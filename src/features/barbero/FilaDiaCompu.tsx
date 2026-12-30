import { Plus, X } from 'lucide-react'
import { useId, useState } from 'react'
import { Controller, useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form'
import { Button, cx, ICON_PROPS, Switch } from '../../components/ui'
import { capitalizar } from '../../lib/texto'
import { FRANJA_POR_DEFECTO, MAX_FRANJAS_POR_DIA, type SemanaFormulario } from './horarios'
import { tramoFranja } from './horariosCompu'

/** Columnas de la semana: día, barra de horas y franjas. La escala de arriba usa las mismas. */
export const COLUMNAS_SEMANA =
  'grid grid-cols-[140px_minmax(0,1fr)_322px] gap-4 px-4 xl:gap-5 xl:px-5 xl:grid-cols-[170px_minmax(0,1fr)_350px]'

const foco = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto'
const claseHora =
  'min-h-9 rounded-swatch border border-borde bg-superficie px-2.5 text-sm text-texto outline-none ' +
  'focus:border-texto aria-invalid:border-aviso'

type FilaDiaCompuProps = { indice: number; nombre: string; formulario: UseFormReturn<SemanaFormulario> }

/** Un día de Mis horarios en compu: el interruptor, la barra de 8 a 22 y las franjas como pastillas. */
export function FilaDiaCompu({ indice, nombre, formulario }: FilaDiaCompuProps) {
  const {
    control,
    register,
    setValue,
    formState: { errors },
  } = formulario
  const { fields, append, remove } = useFieldArray({ control, name: `dias.${indice}.franjas` })
  const dia = useWatch({ control, name: `dias.${indice}` })
  // La franja con los campos a la vista; las demás se ven como pastilla.
  const [editando, setEditando] = useState<number | null>(null)
  const idErrores = useId()
  const Nombre = capitalizar(nombre)
  const erroresDia = errors.dias?.[indice]?.franjas
  const mensajes = fields.flatMap((_, k) => {
    const error = erroresDia?.[k]
    return [error?.horaInicio?.message, error?.horaFin?.message, error?.message].filter(
      (m) => m !== undefined,
    )
  })

  function quitar(k: number) {
    remove(k)
    setEditando(null)
    // Sin franjas, el día queda cerrado.
    if (fields.length === 1) setValue(`dias.${indice}.abierto`, false)
  }

  return (
    <li role="group" aria-label={Nombre} className={cx(COLUMNAS_SEMANA, 'min-h-[60px] items-center py-2')}>
      <Controller
        control={control}
        name={`dias.${indice}.abierto`}
        render={({ field }) => (
          <Switch
            label={Nombre}
            aria-label={`Abrir ${nombre}`}
            className={cx('flex-row-reverse justify-end', !field.value && 'text-apagado!')}
            checked={field.value}
            onCheckedChange={(nuevo) => {
              field.onChange(nuevo)
              setEditando(null)
              if (nuevo && fields.length === 0) append({ ...FRANJA_POR_DEFECTO }, { shouldFocus: false })
            }}
          />
        )}
      />

      {/* Decorativa: las horas se leen en las pastillas. */}
      <div
        aria-hidden
        className={cx('relative h-3 overflow-hidden rounded-full bg-neutro-bg', !dia.abierto && 'opacity-50')}
      >
        {dia.abierto &&
          dia.franjas.map((franja, k) => {
            const tramo = tramoFranja(franja)
            return (
              tramo && (
                <span
                  key={fields[k]?.id ?? k}
                  data-tramo
                  className="absolute inset-y-0 rounded-full bg-oro"
                  style={{ left: `${tramo.izquierda}%`, width: `${tramo.ancho}%` }}
                />
              )
            )
          })}
      </div>

      {!dia.abierto ? (
        <p className="text-detalle">Cerrado</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {fields.map((field, k) => {
            const error = erroresDia?.[k]
            const franja = dia.franjas[k] ?? field
            const quitarFranja = (
              <button
                type="button"
                aria-label={`Quitar franja ${k + 1} del ${nombre}`}
                onClick={() => quitar(k)}
                className={cx(
                  'inline-flex size-8 shrink-0 items-center justify-center rounded-full text-apagado hover:text-texto',
                  foco,
                )}
              >
                <X {...ICON_PROPS} size={15} aria-hidden />
              </button>
            )
            if (editando === k) {
              return (
                <div key={field.id} className="flex items-center gap-1.5">
                  <input
                    type="time"
                    step={300}
                    aria-label="Desde"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={mensajes.length > 0 ? idErrores : undefined}
                    autoFocus
                    className={claseHora}
                    {...register(`dias.${indice}.franjas.${k}.horaInicio`)}
                  />
                  <span aria-hidden className="text-apagado">
                    –
                  </span>
                  <input
                    type="time"
                    step={300}
                    aria-label="Hasta"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={mensajes.length > 0 ? idErrores : undefined}
                    className={claseHora}
                    {...register(`dias.${indice}.franjas.${k}.horaFin`)}
                  />
                  <Button
                    variant="ghost"
                    onClick={() => setEditando(null)}
                    className="min-h-9! px-2.5! text-[13px]!"
                  >
                    Listo
                  </Button>
                  {quitarFranja}
                </div>
              )
            }
            const cargada = franja.horaInicio !== '' && franja.horaFin !== ''
            return (
              <div
                key={field.id}
                className={cx(
                  'inline-flex items-center rounded-full border bg-superficie text-[13px] font-semibold',
                  error ? 'border-aviso' : 'border-borde-fuerte',
                )}
              >
                <button
                  type="button"
                  aria-label={
                    cargada
                      ? `Editar franja ${k + 1} del ${nombre}, ${franja.horaInicio} a ${franja.horaFin}`
                      : `Editar franja ${k + 1} del ${nombre}, sin completar`
                  }
                  aria-describedby={error ? idErrores : undefined}
                  onClick={() => setEditando(k)}
                  className={cx('min-h-8 rounded-full pr-0.5 pl-3 whitespace-nowrap', foco)}
                >
                  {cargada ? `${franja.horaInicio} – ${franja.horaFin}` : 'Completá las horas'}
                </button>
                {quitarFranja}
              </div>
            )
          })}
          {fields.length < MAX_FRANJAS_POR_DIA && (
            <button
              type="button"
              aria-label={`Agregar franja al ${nombre}`}
              onClick={() => {
                append({ horaInicio: '', horaFin: '' }, { shouldFocus: false })
                setEditando(fields.length)
              }}
              className={cx(
                'inline-flex size-9 items-center justify-center rounded-full border border-borde-fuerte transition hover:bg-neutro-bg',
                foco,
              )}
            >
              <Plus {...ICON_PROPS} size={16} aria-hidden />
            </button>
          )}
        </div>
      )}

      {dia.abierto && mensajes.length > 0 && (
        <div id={idErrores} className="col-span-3 pb-1 text-right text-[13px] font-medium text-aviso">
          {mensajes.map((mensaje, i) => (
            <p key={i}>{mensaje}</p>
          ))}
        </div>
      )}
    </li>
  )
}
