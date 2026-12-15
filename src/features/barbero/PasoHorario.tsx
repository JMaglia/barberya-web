import { useState } from 'react'
import { useController, useFormContext } from 'react-hook-form'
import type { FranjaHoraria } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { Caption, Label, SelectableChip, Spinner, TextField } from '../../components/ui'
import { sumarDias } from '../../lib/fechasEnZona'
import { esFecha, huecosDelDia, semanaDe, textoDia, textoDiaRelativo } from './agenda'
import { useAgenda } from './consultas'
import type { TurnoManualFormulario } from './esquemas'
import { horariosPosibles } from './turnoManual'

/** Días que se muestran como chips (desde hoy). Para otros, el campo de fecha. */
const DIAS_RAPIDOS = 7

type PasoHorarioProps = {
  zona: string
  /** Hoy en la zona de la barbería. */
  hoy: string
  franjas: FranjaHoraria[]
  pausaEntreTurnosMin: number
  duracionMin: number
}

/**
 * Paso 3: el día y un horario libre según la duración del servicio (los huecos de la agenda), o "Otra hora":
 * el barbero puede cargar fuera de su horario (el backend solo avisa).
 */
export function PasoHorario({ zona, hoy, franjas, pausaEntreTurnosMin, duracionMin }: PasoHorarioProps) {
  const { control, clearErrors } = useFormContext<TurnoManualFormulario>()
  const { field: dia } = useController({ control, name: 'dia' })
  const { field: hora, fieldState } = useController({ control, name: 'hora' })

  // Misma consulta que la agenda (la semana entera, sin cancelados): comparte la caché.
  const semana = semanaDe(esFecha(dia.value) ? dia.value : hoy)
  const agenda = useAgenda(semana.desde, semana.hasta, false)
  const diaAgenda = agenda.data?.dias.find((d) => d.fecha === dia.value)
  const horarios = diaAgenda
    ? horariosPosibles(
        huecosDelDia({
          fecha: dia.value,
          zona,
          franjas,
          turnos: diaAgenda.turnos,
          bloqueos: diaAgenda.bloqueos,
          pausaEntreTurnosMin,
          ahora: new Date(),
        }),
        duracionMin,
      )
    : []

  // Hasta que el barbero elija, "Otra hora" se abre sola si la hora que ya venía (al volver a este paso o desde un
  // hueco de la agenda) no es uno de los chips. Se sabe recién con la agenda cargada.
  const [otraHoraElegida, setOtraHora] = useState<boolean | null>(null)
  const otraHora =
    otraHoraElegida ?? (hora.value !== '' && !agenda.isPending && !horarios.includes(hora.value))

  function cambiarDia(fecha: string) {
    dia.onChange(fecha)
    hora.onChange('')
    clearErrors('hora')
  }

  function elegirHora(valor: string) {
    hora.onChange(valor)
    clearErrors('hora')
  }

  const diasRapidos = Array.from({ length: DIAS_RAPIDOS }, (_, i) => sumarDias(hoy, i))

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <Label as="h2">Día</Label>
        <div role="group" aria-label="Día" className="flex flex-wrap gap-2">
          {diasRapidos.map((fecha) => (
            <SelectableChip key={fecha} selected={dia.value === fecha} onClick={() => cambiarDia(fecha)}>
              {textoDiaRelativo(fecha, hoy)}
            </SelectableChip>
          ))}
        </div>
        <TextField
          label="Otra fecha"
          type="date"
          min={sumarDias(hoy, -1)}
          max={sumarDias(hoy, 365)}
          value={dia.value}
          onChange={(e) => {
            if (esFecha(e.target.value)) cambiarDia(e.target.value)
          }}
        />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <Label as="h2">Horario</Label>
          <Caption>{textoDia(dia.value)}</Caption>
        </div>
        {agenda.isPending ? (
          <div className="flex justify-center py-4">
            <Spinner size={22} />
          </div>
        ) : (
          <>
            {agenda.isError && <Caption>No pudimos traer tus horarios libres: elegí otra hora.</Caption>}
            {agenda.isSuccess && horarios.length === 0 && (
              <Caption>No te quedan horarios libres este día: elegí otra hora.</Caption>
            )}
            <div role="group" aria-label="Horarios libres" className="grid grid-cols-4 gap-2">
              {horarios.map((valor) => (
                <SelectableChip
                  key={valor}
                  selected={!otraHora && hora.value === valor}
                  onClick={() => {
                    setOtraHora(false)
                    elegirHora(valor)
                  }}
                  className="justify-center font-titulo"
                >
                  {valor}
                </SelectableChip>
              ))}
              <SelectableChip
                selected={otraHora}
                onClick={() => {
                  setOtraHora(true)
                  elegirHora('')
                }}
                className="col-span-2 justify-center"
              >
                Otra hora
              </SelectableChip>
            </div>
          </>
        )}
        {otraHora && (
          <TextField
            label="Hora"
            type="time"
            step={300}
            hint="Podés cargarlo aunque quede fuera de tu horario."
            value={hora.value}
            onChange={(e) => {
              setOtraHora(true)
              elegirHora(e.target.value)
            }}
          />
        )}
        <AvisoError>{fieldState.error?.message}</AvisoError>
      </div>
    </div>
  )
}
