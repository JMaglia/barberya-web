import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { esApiError } from '../../api/errors'
import type { CategoriaGastoResponse, GastoResponse, ProveedorResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { Button, SelectField, Spinner, useToast } from '../../components/ui'
import { aplicarErrorApi } from '../../lib/errores'
import { linkTexto } from '../../lib/estilos'
import { precioParaEditar } from '../../lib/formatoPrecio'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { CampoPastilla } from './CampoPastilla'
import { useActualizarGasto, useCategoriasGasto, useCrearGasto, useProveedores } from './consultas'
import { gastoEsquema, type GastoFormulario, type GastoValidado } from './esquemas'
import { cambiosGasto, pedidoAltaGasto, RUTA_CATEGORIAS_GASTO } from './gastos'
import { IconoAgenda, IconoBillete, IconoCheckCirculo, IconoDocumento } from './iconos'
import { RUTA_PROVEEDORES } from './proveedores'

const CAMPOS = ['descripcion', 'monto', 'fecha', 'categoriaId', 'cantidad', 'proveedorId'] as const

type FormularioGastoProps = {
  /** null: alta. */
  gasto: GastoResponse | null
  /** Fecha por defecto del alta ("YYYY-MM-DD", hoy en la zona de la barbería). */
  hoy: string
  onGuardado: (gasto: GastoResponse) => void
  onCancelar?: () => void
}

/**
 * Formulario de gasto variable (alta en Nuevo gasto y edición en el modal del detalle). Espera a tener las
 * categorías y los proveedores activos: así los selects arrancan con los del gasto elegidos. Un 404 al editar (el gasto ya no existe) avisa con un
 * toast: la lista se relee y el modal se cierra solo.
 */
export function FormularioGasto(props: FormularioGastoProps) {
  const categorias = useCategoriasGasto()
  const proveedores = useProveedores(false)

  if (categorias.isPending || proveedores.isPending) {
    return (
      <div className="flex justify-center py-10">
        <Spinner size={28} />
      </div>
    )
  }
  if (categorias.isError) {
    return <ErrorDeCarga error={categorias.error} onReintentar={() => void categorias.refetch()} />
  }
  if (proveedores.isError) {
    return <ErrorDeCarga error={proveedores.error} onReintentar={() => void proveedores.refetch()} />
  }
  return <Formulario {...props} categorias={categorias.data} proveedores={proveedores.data} />
}

function Formulario({
  gasto,
  hoy,
  onGuardado,
  onCancelar,
  categorias,
  proveedores,
}: FormularioGastoProps & { categorias: CategoriaGastoResponse[]; proveedores: ProveedorResponse[] }) {
  const { toast } = useToast()
  const espera = useEsperaReintento()
  const crear = useCrearGasto()
  const actualizar = useActualizarGasto()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<GastoFormulario, unknown, GastoValidado>({
    resolver: zodResolver(gastoEsquema),
    defaultValues: gasto
      ? {
          descripcion: gasto.descripcion,
          monto: precioParaEditar(gasto.monto),
          fecha: gasto.fecha,
          categoriaId: gasto.categoria ? String(gasto.categoria.id) : '',
          cantidad: gasto.cantidad === null ? '' : String(gasto.cantidad),
          proveedorId: gasto.proveedor ? String(gasto.proveedor.id) : '',
        }
      : { descripcion: '', monto: '', fecha: hoy, categoriaId: '', cantidad: '1', proveedorId: '' },
  })

  // Un gasto viejo puede tener un proveedor dado de baja: se puede dejar, pero no elegir para otro gasto.
  const proveedorDeBaja =
    gasto?.proveedor && !proveedores.some((p) => p.id === gasto.proveedor?.id) ? gasto.proveedor : null

  async function enviar(datos: GastoValidado) {
    try {
      if (gasto) {
        const pedido = cambiosGasto(datos, gasto)
        if (Object.keys(pedido).length === 0) {
          toast({ tipo: 'info', mensaje: 'No hay cambios para guardar' })
          return
        }
        const guardado = await actualizar.mutateAsync({ id: gasto.id, datos: pedido })
        toast({ tipo: 'exito', mensaje: 'Guardamos los cambios' })
        onGuardado(guardado)
      } else {
        onGuardado(await crear.mutateAsync(pedidoAltaGasto(datos)))
      }
    } catch (e) {
      if (gasto && esApiError(e) && e.status === 404) {
        toast({ tipo: 'error', mensaje: e.detail })
        return
      }
      espera.iniciar(aplicarErrorApi(e, setError, CAMPOS))
    }
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
      <CampoPastilla
        label="Concepto"
        requisito="obligatorio"
        icono={<IconoDocumento />}
        placeholder="Navajas, shampoo, toallas…"
        error={errors.descripcion?.message}
        {...register('descripcion')}
      />
      <div className="grid grid-cols-2 gap-3">
        <CampoPastilla
          label="Monto"
          requisito="obligatorio"
          icono={<IconoBillete />}
          inputMode="decimal"
          placeholder="8000"
          error={errors.monto?.message}
          {...register('monto')}
        />
        <CampoPastilla
          label="Cantidad"
          requisito="opcional"
          inputMode="numeric"
          error={errors.cantidad?.message}
          {...register('cantidad')}
        />
      </div>
      <CampoPastilla
        label="Fecha"
        requisito="obligatorio"
        icono={<IconoAgenda />}
        type="date"
        error={errors.fecha?.message}
        {...register('fecha')}
      />
      <SelectField label="Categoría" error={errors.categoriaId?.message} {...register('categoriaId')}>
        <option value="">Elegí una categoría</option>
        {categorias.map((categoria) => (
          <option key={categoria.id} value={String(categoria.id)}>
            {categoria.nombre}
          </option>
        ))}
      </SelectField>
      {categorias.length === 0 && (
        <p className="text-detalle">
          No tenés categorías.{' '}
          <Link to={RUTA_CATEGORIAS_GASTO} className={linkTexto}>
            Creá una
          </Link>
        </p>
      )}
      <SelectField
        label="Proveedor (opcional)"
        error={errors.proveedorId?.message}
        {...register('proveedorId')}
      >
        <option value="">Sin proveedor</option>
        {proveedores.map((proveedor) => (
          <option key={proveedor.id} value={String(proveedor.id)}>
            {proveedor.nombre}
          </option>
        ))}
        {proveedorDeBaja && (
          <option value={String(proveedorDeBaja.id)}>{proveedorDeBaja.nombre} (dado de baja)</option>
        )}
      </SelectField>
      {proveedores.length === 0 && !proveedorDeBaja && (
        <p className="text-detalle">
          No tenés proveedores.{' '}
          <Link to={RUTA_PROVEEDORES} className={linkTexto}>
            Cargá uno
          </Link>
        </p>
      )}

      <AvisoError>{errors.root?.message}</AvisoError>
      {/* En el alta, "Guardar gasto" queda fijo abajo (diseño D2b); en el modal de edición va al final. */}
      <div className={gasto ? undefined : 'sticky bottom-0 z-10 -mb-2 bg-fondo pt-3 pb-4'}>
        <Button
          type="submit"
          fullWidth
          iconLeft={<IconoCheckCirculo />}
          loading={crear.isPending || actualizar.isPending}
          disabled={espera.esperando}
        >
          {espera.esperando
            ? `Probá de nuevo en ${espera.texto}`
            : gasto
              ? 'Guardar cambios'
              : 'Guardar gasto'}
        </Button>
      </div>
      {onCancelar && (
        <Button variant="ghost" fullWidth onClick={onCancelar}>
          Cancelar
        </Button>
      )}
    </form>
  )
}
