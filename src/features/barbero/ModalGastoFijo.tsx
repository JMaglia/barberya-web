import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Trash2, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { esApiError } from '../../api/errors'
import type { GastoFijoDelMes } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { Button, Chip, ICON_PROPS, Modal, TextField, useToast } from '../../components/ui'
import { aplicarErrorApi } from '../../lib/errores'
import { formatoPrecio, precioParaEditar } from '../../lib/formatoPrecio'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { useBajaGastoFijo, useDeshacerPagoFijo, useRegistrarPagoFijo } from './consultas'
import { pagoFijoEsquema, type PagoFijoFormulario, type PagoFijoValidado } from './esquemas'
import { FormularioGastoFijo } from './FormularioGastoFijo'
import { textoFechaGasto } from './gastos'
import { fechaPagoPorDefecto, textoVencimiento } from './gastosFijos'

const MENSAJE_GENERICO = 'No pudimos guardar el cambio. Probá de nuevo.'
const CAMPOS_PAGO = ['monto', 'fecha'] as const

export type ModoFijo = 'detalle' | 'editar' | 'baja' | 'pagar' | 'deshacer'

const TITULOS: Record<ModoFijo, string> = {
  detalle: 'Detalle del gasto fijo',
  editar: 'Editar gasto fijo',
  baja: '¿Dar de baja este gasto fijo?',
  pagar: 'Registrar pago',
  deshacer: '¿Deshacer el pago?',
}

type ModalGastoFijoProps = {
  /** El fijo abierto; undefined cierra el modal (también si desapareció de la lista al releerla). */
  fijo: GastoFijoDelMes | undefined
  /** Mes que se muestra (el del pago). */
  anio: number
  mes: number
  /** "Registrar pago" desde la fila abre directo el pago. */
  modoInicial: ModoFijo
  onClose: () => void
}

/** Un gasto fijo del mes: detalle, editar, registrar o deshacer el pago y dar de baja, con confirmaciones. */
export function ModalGastoFijo({ fijo, anio, mes, modoInicial, onClose }: ModalGastoFijoProps) {
  const { toast } = useToast()
  const baja = useBajaGastoFijo()
  const deshacer = useDeshacerPagoFijo()
  const [modo, setModo] = useState<ModoFijo>(modoInicial)
  const [error, setError] = useState<string | null>(null)

  function irA(nuevo: ModoFijo) {
    setError(null)
    setModo(nuevo)
  }

  /** 404: ya no existe (o lo dieron de baja): avisa y cierra; la lista se relee sola. */
  function manejarError(e: unknown) {
    if (esApiError(e) && e.status === 404) {
      toast({ tipo: 'error', mensaje: e.detail })
      onClose()
      return
    }
    setError(esApiError(e) ? e.detail : MENSAJE_GENERICO)
  }

  async function confirmarBaja(f: GastoFijoDelMes) {
    setError(null)
    try {
      await baja.mutateAsync(f.gastoFijoId)
      toast({ tipo: 'exito', mensaje: `Diste de baja ${f.concepto}` })
      onClose()
    } catch (e) {
      manejarError(e)
    }
  }

  async function confirmarDeshacer(f: GastoFijoDelMes, gastoId: number) {
    setError(null)
    try {
      await deshacer.mutateAsync({ id: f.gastoFijoId, gastoId })
      toast({ tipo: 'exito', mensaje: 'Deshicimos el pago' })
      irA('detalle')
    } catch (e) {
      manejarError(e)
    }
  }

  const pagado = fijo?.pago ?? null

  return (
    <Modal
      open={fijo !== undefined}
      onClose={onClose}
      title={TITULOS[modo]}
      footer={
        fijo && modo === 'detalle' ? (
          <>
            {fijo.activo && fijo.estado === 'PENDIENTE' && (
              <Button fullWidth onClick={() => irA('pagar')}>
                Registrar pago
              </Button>
            )}
            {pagado && (
              <Button
                variant="secondary"
                fullWidth
                iconLeft={<Undo2 {...ICON_PROPS} size={18} aria-hidden />}
                onClick={() => irA('deshacer')}
              >
                Deshacer pago
              </Button>
            )}
            {fijo.activo && (
              <>
                <Button
                  variant="secondary"
                  fullWidth
                  iconLeft={<Pencil {...ICON_PROPS} size={18} aria-hidden />}
                  onClick={() => irA('editar')}
                >
                  Editar
                </Button>
                <Button
                  variant="ghost"
                  fullWidth
                  className="text-aviso!"
                  iconLeft={<Trash2 {...ICON_PROPS} size={18} aria-hidden />}
                  onClick={() => irA('baja')}
                >
                  Dar de baja
                </Button>
              </>
            )}
          </>
        ) : fijo && modo === 'baja' ? (
          <>
            <Button
              variant="secondary"
              fullWidth
              className="text-aviso!"
              loading={baja.isPending}
              onClick={() => void confirmarBaja(fijo)}
            >
              Sí, dar de baja
            </Button>
            <Button variant="ghost" fullWidth onClick={() => irA('detalle')}>
              Cancelar
            </Button>
          </>
        ) : fijo && pagado && modo === 'deshacer' ? (
          <>
            <Button
              variant="secondary"
              fullWidth
              className="text-aviso!"
              loading={deshacer.isPending}
              onClick={() => void confirmarDeshacer(fijo, pagado.gastoId)}
            >
              Sí, deshacer
            </Button>
            <Button variant="ghost" fullWidth onClick={() => irA('detalle')}>
              Cancelar
            </Button>
          </>
        ) : undefined
      }
    >
      {fijo && modo === 'detalle' && <DatosGastoFijo fijo={fijo} />}
      {fijo && modo === 'editar' && (
        <FormularioGastoFijo
          fijo={fijo}
          onGuardado={() => irA('detalle')}
          onCancelar={() => irA('detalle')}
        />
      )}
      {fijo && modo === 'pagar' && (
        <FormularioPago
          fijo={fijo}
          anio={anio}
          mes={mes}
          onPagado={() => irA('detalle')}
          onNoEncontrado={onClose}
          onCancelar={() => irA('detalle')}
        />
      )}
      {fijo && modo === 'baja' && (
        <div className="flex flex-col gap-3">
          <p>
            «{fijo.concepto}» deja de aparecer en los próximos meses. Los pagos que ya registraste quedan en
            tus gastos.
          </p>
          <AvisoError>{error}</AvisoError>
        </div>
      )}
      {fijo && modo === 'deshacer' && (
        <div className="flex flex-col gap-3">
          {pagado ? (
            <p>
              Se borra el pago de {formatoPrecio(pagado.monto)} y «{fijo.concepto}» vuelve a quedar pendiente
              este mes.
            </p>
          ) : (
            <p>Este gasto fijo ya no tiene un pago registrado este mes.</p>
          )}
          <AvisoError>{error}</AvisoError>
        </div>
      )}
    </Modal>
  )
}

function DatosGastoFijo({ fijo }: { fijo: GastoFijoDelMes }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[15px]">
      <dt className="text-apagado">Concepto</dt>
      <dd className="font-semibold break-words text-texto">{fijo.concepto}</dd>
      <dt className="text-apagado">Monto</dt>
      <dd className="font-semibold text-texto">{formatoPrecio(fijo.monto)}</dd>
      <dt className="text-apagado">Vencimiento</dt>
      <dd className="text-texto">{textoVencimiento(fijo.diaDelMes)}</dd>
      <dt className="text-apagado">Este mes</dt>
      <dd className="flex flex-wrap gap-2">
        <EstadoFijo fijo={fijo} />
        {!fijo.activo && <Chip>Dado de baja</Chip>}
      </dd>
      {fijo.pago && (
        <>
          <dt className="text-apagado">Pago</dt>
          <dd className="text-texto">
            {formatoPrecio(fijo.pago.monto)}
            <span className="text-apagado"> · {textoFechaGasto(fijo.pago.fecha)}</span>
          </dd>
        </>
      )}
    </dl>
  )
}

/** "Pagado" / "Pendiente". */
export function EstadoFijo({ fijo }: { fijo: GastoFijoDelMes }) {
  return fijo.estado === 'PAGADO' ? <Chip variant="disponible">Pagado</Chip> : <Chip>Pendiente</Chip>
}

type FormularioPagoProps = {
  fijo: GastoFijoDelMes
  anio: number
  mes: number
  onPagado: () => void
  onNoEncontrado: () => void
  onCancelar: () => void
}

/**
 * Pago del mes con el monto de la plantilla y el día del fijo, editables (la luz cambia todos los meses). 409: ya
 * estaba pagado (lo pagaron en otra pestaña): se muestra el detail y la lista se relee.
 */
function FormularioPago({ fijo, anio, mes, onPagado, onNoEncontrado, onCancelar }: FormularioPagoProps) {
  const { toast } = useToast()
  const espera = useEsperaReintento()
  const pagar = useRegistrarPagoFijo()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<PagoFijoFormulario, unknown, PagoFijoValidado>({
    resolver: zodResolver(pagoFijoEsquema),
    defaultValues: {
      monto: precioParaEditar(fijo.monto),
      fecha: fechaPagoPorDefecto(anio, mes, fijo.diaDelMes),
    },
  })

  async function enviar(datos: PagoFijoValidado) {
    try {
      await pagar.mutateAsync({ id: fijo.gastoFijoId, datos: { anio, mes, ...datos } })
      toast({ tipo: 'exito', mensaje: 'Registramos el pago' })
      onPagado()
    } catch (e) {
      if (esApiError(e) && e.status === 409) {
        setError('root', { message: e.detail })
        return
      }
      if (esApiError(e) && e.status === 404) {
        toast({ tipo: 'error', mensaje: e.detail })
        onNoEncontrado()
        return
      }
      espera.iniciar(aplicarErrorApi(e, setError, CAMPOS_PAGO))
    }
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
      <p>Pago de «{fijo.concepto}» de este mes. Se suma a tus gastos con la fecha que elijas.</p>
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Monto"
          inputMode="decimal"
          prefix="$"
          error={errors.monto?.message}
          {...register('monto')}
        />
        <TextField label="Fecha" type="date" error={errors.fecha?.message} {...register('fecha')} />
      </div>
      <AvisoError>{errors.root?.message}</AvisoError>
      <Button type="submit" fullWidth loading={pagar.isPending} disabled={espera.esperando}>
        {espera.esperando ? `Probá de nuevo en ${espera.texto}` : 'Registrar pago'}
      </Button>
      <Button variant="ghost" fullWidth onClick={onCancelar}>
        Cancelar
      </Button>
    </form>
  )
}
