import { zodResolver } from '@hookform/resolvers/zod'
import { useId } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import type { BarberiaResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { Button, Caption, Card, SelectableChip, Spinner, useToast } from '../../components/ui'
import { aplicarErrorApi } from '../../lib/errores'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { useActualizarBarberia, useBarberia } from './consultas'
import { PantallaPanel } from './PantallaPanel'
import { NOMBRES_REGLAS, opcionesConValor, REGLAS, type ReglaReserva } from './reglasReserva'

function campoRegla(regla: ReglaReserva) {
  const { min, max, mensajeRango } = REGLAS[regla]
  return z.number().int(mensajeRango).min(min, mensajeRango).max(max, mensajeRango)
}

const esquema = z.object({
  cancelarHastaHoras: campoRegla('cancelarHastaHoras'),
  reservaMaxDias: campoRegla('reservaMaxDias'),
  reservaMinMinutos: campoRegla('reservaMinMinutos'),
  pausaEntreTurnosMin: campoRegla('pausaEntreTurnosMin'),
})

type Reglas = z.infer<typeof esquema>

const VOLVER_A = '/panel/configuracion'

/** Reglas de reserva (diseño D7): cancelación, días hacia adelante, anticipación mínima y pausa entre turnos. */
export function ReglasReservaPage() {
  const barberia = useBarberia()
  return (
    <PantallaPanel titulo="Reglas de reserva" bajada="Cómo te reservan tus clientes" volverA={VOLVER_A}>
      {barberia.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : barberia.isError ? (
        <ErrorDeCarga error={barberia.error} onReintentar={() => void barberia.refetch()} />
      ) : (
        <FormularioReglas barberia={barberia.data} />
      )}
    </PantallaPanel>
  )
}

function FormularioReglas({ barberia }: { barberia: BarberiaResponse }) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const espera = useEsperaReintento()
  const actualizar = useActualizarBarberia()
  const idBase = useId()

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Reglas>({
    resolver: zodResolver(esquema),
    defaultValues: {
      cancelarHastaHoras: barberia.cancelarHastaHoras,
      reservaMaxDias: barberia.reservaMaxDias,
      reservaMinMinutos: barberia.reservaMinMinutos,
      pausaEntreTurnosMin: barberia.pausaEntreTurnosMin,
    },
  })

  async function enviar(reglas: Reglas) {
    try {
      await actualizar.mutateAsync(reglas)
      toast({ tipo: 'exito', mensaje: 'Guardamos las reglas' })
      navigate(VOLVER_A)
    } catch (e) {
      espera.iniciar(aplicarErrorApi(e, setError, NOMBRES_REGLAS))
    }
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
      {NOMBRES_REGLAS.map((regla) => {
        const { titulo, ayuda, texto } = REGLAS[regla]
        const idTitulo = `${idBase}-${regla}`
        const idError = `${idTitulo}-error`
        const error = errors[regla]?.message
        return (
          <Controller
            key={regla}
            control={control}
            name={regla}
            render={({ field }) => (
              <Card
                role="group"
                aria-labelledby={idTitulo}
                aria-describedby={error ? idError : undefined}
                className="flex flex-col gap-3"
              >
                <div className="flex flex-col gap-1">
                  <h2 id={idTitulo} className="font-titulo text-base font-bold">
                    {titulo}
                  </h2>
                  <Caption>{ayuda}</Caption>
                </div>
                <div className="flex flex-wrap gap-2">
                  {opcionesConValor(regla, barberia[regla]).map((opcion) => (
                    <SelectableChip
                      key={opcion}
                      selected={field.value === opcion}
                      onClick={() => field.onChange(opcion)}
                    >
                      {texto(opcion)}
                    </SelectableChip>
                  ))}
                </div>
                {error && (
                  <p id={idError} className="text-[13px] font-medium text-aviso">
                    {error}
                  </p>
                )}
              </Card>
            )}
          />
        )
      })}

      <AvisoError>{errors.root?.message}</AvisoError>
      <Button type="submit" fullWidth loading={actualizar.isPending} disabled={espera.esperando}>
        {espera.esperando ? `Probá de nuevo en ${espera.texto}` : 'Guardar reglas'}
      </Button>
    </form>
  )
}
