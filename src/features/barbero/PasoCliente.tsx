import { Info, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { esApiError } from '../../api/errors'
import type { ClienteBusquedaResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { Avatar, Button, Caption, Card, ICON_PROPS, Label, Spinner, TextField } from '../../components/ui'
import { useValorDiferido } from '../../lib/useValorDiferido'
import { BUSQUEDA_MIN, useBuscarClientes } from './consultas'
import type { TurnoManualFormulario } from './esquemas'

/** Paso 1: buscar una ficha por nombre o teléfono, o cargar un cliente nuevo (B7). */
export function PasoCliente() {
  const { control, setValue, clearErrors, formState } = useFormContext<TurnoManualFormulario>()
  const cliente = useWatch({ control, name: 'cliente' })
  const clienteNuevo = useWatch({ control, name: 'clienteNuevo' })
  const [texto, setTexto] = useState('')
  const errorCliente = formState.errors.cliente?.message

  function elegir(elegido: ClienteBusquedaResponse | null) {
    setValue('cliente', elegido)
    setValue('clienteNuevo', null)
    clearErrors(['cliente', 'clienteNuevo'])
  }

  function cargarNuevo() {
    // Si escribió un nombre en la búsqueda, se aprovecha.
    const nombre = /\d/.test(texto) ? '' : texto.trim()
    const telefono = /\d/.test(texto) ? texto.trim() : ''
    setValue('cliente', null)
    setValue('clienteNuevo', { nombre, telefono, email: '' })
    clearErrors(['cliente', 'clienteNuevo'])
  }

  if (cliente) {
    return (
      <div className="flex flex-col gap-3">
        <Label>Cliente</Label>
        <Card className="flex items-center gap-3">
          <Avatar name={cliente.nombre} size="sm" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-semibold">{cliente.nombre}</span>
            {cliente.telefono && <span className="truncate text-detalle">{cliente.telefono}</span>}
          </span>
          <Button variant="ghost" className="shrink-0" onClick={() => elegir(null)}>
            Cambiar
          </Button>
        </Card>
        <AvisoError>{errorCliente}</AvisoError>
      </div>
    )
  }

  if (clienteNuevo) return <FormularioClienteNuevo onBuscar={() => elegir(null)} />

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Label as="h2">Cliente</Label>
        <Button
          variant="secondary"
          className="min-h-9 px-3 text-[13px]"
          iconLeft={<Plus {...ICON_PROPS} size={16} aria-hidden />}
          onClick={cargarNuevo}
        >
          Nuevo cliente
        </Button>
      </div>
      <TextField
        label="Buscar cliente"
        type="search"
        placeholder="Nombre o teléfono…"
        autoComplete="off"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />
      <ResultadosBusqueda texto={texto.trim()} onElegir={elegir} onNuevo={cargarNuevo} />
      <AvisoError>{errorCliente}</AvisoError>
    </div>
  )
}

function ResultadosBusqueda({
  texto,
  onElegir,
  onNuevo,
}: {
  texto: string
  onElegir: (cliente: ClienteBusquedaResponse) => void
  onNuevo: () => void
}) {
  const diferido = useValorDiferido(texto)
  const busqueda = useBuscarClientes(diferido)

  if (texto.length === 0) {
    return (
      <Caption className="flex items-center gap-2">
        <Search {...ICON_PROPS} size={16} aria-hidden />
        Buscá por nombre o celular, o cargá uno nuevo.
      </Caption>
    )
  }
  if (texto.length < BUSQUEDA_MIN) return <Caption>Escribí al menos {BUSQUEDA_MIN} letras o números.</Caption>
  if (busqueda.isError) {
    return (
      <AvisoError>
        {esApiError(busqueda.error) ? busqueda.error.detail : 'No pudimos buscar. Probá de nuevo.'}
      </AvisoError>
    )
  }
  if (busqueda.isPending || diferido !== texto) {
    if (!busqueda.data) {
      return (
        <div className="flex justify-center py-4">
          <Spinner size={22} />
        </div>
      )
    }
  }
  const resultados = busqueda.data ?? []
  if (resultados.length === 0) {
    return (
      <div className="flex flex-col items-start gap-2">
        <Caption>No encontramos a nadie con “{diferido}”.</Caption>
        <Button variant="ghost" className="px-0" onClick={onNuevo}>
          Cargarlo como cliente nuevo
        </Button>
      </div>
    )
  }
  return (
    <ul className="flex flex-col gap-2" aria-label="Clientes encontrados">
      {resultados.map((cliente) => (
        <li key={cliente.id}>
          <Card
            interactive
            padding="sm"
            onClick={() => onElegir(cliente)}
            aria-label={cliente.telefono ? `${cliente.nombre}, ${cliente.telefono}` : cliente.nombre}
            className="flex items-center gap-3"
          >
            <Avatar name={cliente.nombre} size="sm" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-semibold">{cliente.nombre}</span>
              {cliente.telefono && <span className="truncate text-detalle">{cliente.telefono}</span>}
            </span>
          </Card>
        </li>
      ))}
    </ul>
  )
}

/** B7: nombre y celular obligatorios, mail opcional. */
function FormularioClienteNuevo({ onBuscar }: { onBuscar: () => void }) {
  const {
    register,
    formState: { errors },
  } = useFormContext<TurnoManualFormulario>()
  const e = errors.clienteNuevo
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <Label>Nuevo cliente</Label>
        <Button variant="ghost" className="min-h-9 px-3 text-[13px]" onClick={onBuscar}>
          Buscar uno existente
        </Button>
      </div>
      <TextField
        label="Nombre y apellido"
        placeholder="Ej: Juan Pérez"
        autoComplete="off"
        error={e?.nombre?.message}
        {...register('clienteNuevo.nombre')}
      />
      <TextField
        label="Celular"
        type="tel"
        inputMode="tel"
        placeholder="Ej: 11 1234-5678"
        autoComplete="off"
        error={e?.telefono?.message}
        {...register('clienteNuevo.telefono')}
      />
      <TextField
        label="Mail (opcional)"
        type="email"
        placeholder="Ej: juanperez@email.com"
        autoComplete="off"
        error={e?.email?.message}
        {...register('clienteNuevo.email')}
      />
      <Caption className="flex items-start gap-2">
        <Info {...ICON_PROPS} size={16} aria-hidden className="mt-0.5 shrink-0" />
        Queda guardado en tus clientes para la próxima vez.
      </Caption>
    </div>
  )
}
