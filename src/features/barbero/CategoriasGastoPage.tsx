import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm, type UseFormSetError } from 'react-hook-form'
import { esApiError } from '../../api/errors'
import type { CategoriaGastoResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import {
  Button,
  Card,
  cx,
  EmptyState,
  ICON_PROPS,
  Modal,
  Spinner,
  TextField,
  useToast,
} from '../../components/ui'
import { aplicarErrorApi, esPlanInsuficiente } from '../../lib/errores'
import { useEsperaReintento } from '../../lib/useEsperaReintento'
import { AvisoPlanPro } from './AvisoPlanPro'
import {
  useBorrarCategoriaGasto,
  useCategoriasGasto,
  useCrearCategoriaGasto,
  useRenombrarCategoriaGasto,
} from './consultas'
import { categoriaGastoEsquema, type CategoriaGastoFormulario } from './esquemas'
import { PantallaPanel } from './PantallaPanel'

const CAMPOS = ['nombre'] as const
const MENSAJE_GENERICO = 'No pudimos guardar el cambio. Probá de nuevo.'

type EnModal = { modo: 'renombrar' | 'borrar'; categoria: CategoriaGastoResponse } | null

const claseBotonIcono = cx(
  'inline-flex size-10 shrink-0 items-center justify-center rounded-full text-texto transition hover:bg-neutro-bg',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
)

/** Categorías de gastos (en Ajustes): crear, renombrar y borrar las que no tienen gastos. */
export function CategoriasGastoPage() {
  const categorias = useCategoriasGasto()
  const [enModal, setEnModal] = useState<EnModal>(null)
  const cerrar = () => setEnModal(null)

  const encabezado = {
    titulo: 'Categorías de gastos',
    bajada: 'Para ordenar lo que gastás',
    volverA: '/panel/configuracion',
  }

  if (esPlanInsuficiente(categorias.error)) {
    return (
      <PantallaPanel {...encabezado}>
        <AvisoPlanPro />
      </PantallaPanel>
    )
  }

  return (
    <PantallaPanel {...encabezado}>
      <FormularioNuevaCategoria />

      {categorias.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : categorias.isError ? (
        <ErrorDeCarga error={categorias.error} onReintentar={() => void categorias.refetch()} />
      ) : categorias.data.length === 0 ? (
        <EmptyState
          icon={<Tags {...ICON_PROPS} aria-hidden />}
          title="Todavía no tenés categorías"
          text="Creá una para poder registrar tus gastos."
        />
      ) : (
        <Card padding="none">
          <ul className="divide-y divide-borde">
            {categorias.data.map((categoria) => (
              <li key={categoria.id} className="flex min-h-14 items-center gap-1 py-1 pr-2 pl-4">
                <span className="min-w-0 flex-1 truncate font-medium">{categoria.nombre}</span>
                <button
                  type="button"
                  aria-label={`Renombrar ${categoria.nombre}`}
                  className={claseBotonIcono}
                  onClick={() => setEnModal({ modo: 'renombrar', categoria })}
                >
                  <Pencil {...ICON_PROPS} size={18} aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={`Borrar ${categoria.nombre}`}
                  className={claseBotonIcono}
                  onClick={() => setEnModal({ modo: 'borrar', categoria })}
                >
                  <Trash2 {...ICON_PROPS} size={18} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Modal open={enModal?.modo === 'renombrar'} onClose={cerrar} title="Renombrar categoría">
        {enModal?.modo === 'renombrar' && (
          <FormularioRenombrar categoria={enModal.categoria} onListo={cerrar} />
        )}
      </Modal>
      {/* El key hace que cada confirmación arranque sin el error de la anterior. */}
      <ConfirmarBorrado
        key={enModal?.categoria.id ?? 0}
        categoria={enModal?.modo === 'borrar' ? enModal.categoria : null}
        onListo={cerrar}
      />
    </PantallaPanel>
  )
}

/** 409 (nombre repetido, sin codigo): el detail va en el campo, como en servicios. */
function useEnviarNombre(setError: UseFormSetError<CategoriaGastoFormulario>) {
  const espera = useEsperaReintento()
  function manejarError(e: unknown) {
    if (esApiError(e) && e.status === 409) {
      setError('nombre', { message: e.detail }, { shouldFocus: true })
      return
    }
    espera.iniciar(aplicarErrorApi(e, setError, CAMPOS))
  }
  return { espera, manejarError }
}

function FormularioNuevaCategoria() {
  const { toast } = useToast()
  const crear = useCrearCategoriaGasto()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<CategoriaGastoFormulario>({
    resolver: zodResolver(categoriaGastoEsquema),
    defaultValues: { nombre: '' },
  })
  const { espera, manejarError } = useEnviarNombre(setError)

  async function enviar(datos: CategoriaGastoFormulario) {
    try {
      const creada = await crear.mutateAsync(datos)
      toast({ tipo: 'exito', mensaje: `Agregamos ${creada.nombre}` })
      reset()
    } catch (e) {
      manejarError(e)
    }
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-3">
      <TextField
        label="Nueva categoría"
        placeholder="Productos, mantenimiento…"
        error={errors.nombre?.message}
        {...register('nombre')}
      />
      <AvisoError>{errors.root?.message}</AvisoError>
      <Button
        type="submit"
        variant="secondary"
        fullWidth
        loading={crear.isPending}
        disabled={espera.esperando}
        iconLeft={<Plus {...ICON_PROPS} size={18} aria-hidden />}
      >
        {espera.esperando ? `Probá de nuevo en ${espera.texto}` : 'Agregar categoría'}
      </Button>
    </form>
  )
}

function FormularioRenombrar({
  categoria,
  onListo,
}: {
  categoria: CategoriaGastoResponse
  onListo: () => void
}) {
  const { toast } = useToast()
  const renombrar = useRenombrarCategoriaGasto()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CategoriaGastoFormulario>({
    resolver: zodResolver(categoriaGastoEsquema),
    defaultValues: { nombre: categoria.nombre },
  })
  const { espera, manejarError } = useEnviarNombre(setError)

  async function enviar(datos: CategoriaGastoFormulario) {
    if (datos.nombre === categoria.nombre) {
      toast({ tipo: 'info', mensaje: 'No hay cambios para guardar' })
      return
    }
    try {
      await renombrar.mutateAsync({ id: categoria.id, datos })
      toast({ tipo: 'exito', mensaje: 'Guardamos los cambios' })
      onListo()
    } catch (e) {
      manejarError(e)
    }
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
      <TextField label="Nombre" error={errors.nombre?.message} {...register('nombre')} />
      <AvisoError>{errors.root?.message}</AvisoError>
      <Button type="submit" fullWidth loading={renombrar.isPending} disabled={espera.esperando}>
        {espera.esperando ? `Probá de nuevo en ${espera.texto}` : 'Guardar'}
      </Button>
      <Button variant="ghost" fullWidth onClick={onListo}>
        Cancelar
      </Button>
    </form>
  )
}

function ConfirmarBorrado({
  categoria,
  onListo,
}: {
  categoria: CategoriaGastoResponse | null
  onListo: () => void
}) {
  const { toast } = useToast()
  const borrar = useBorrarCategoriaGasto()
  const [error, setError] = useState<string | null>(null)

  async function confirmar(c: CategoriaGastoResponse) {
    setError(null)
    try {
      await borrar.mutateAsync(c.id)
      toast({ tipo: 'exito', mensaje: `Borramos ${c.nombre}` })
      onListo()
    } catch (e) {
      // 409: tiene gastos cargados (el backend no manda codigo, se muestra su detail). 404: ya no existe.
      if (esApiError(e) && e.status === 404) {
        toast({ tipo: 'error', mensaje: e.detail })
        onListo()
        return
      }
      setError(esApiError(e) ? e.detail : MENSAJE_GENERICO)
    }
  }

  return (
    <Modal
      open={categoria !== null}
      onClose={onListo}
      title={categoria ? `¿Borrar ${categoria.nombre}?` : ''}
      footer={
        categoria && (
          <>
            <Button
              variant="secondary"
              fullWidth
              className="text-aviso!"
              loading={borrar.isPending}
              onClick={() => void confirmar(categoria)}
            >
              Sí, borrar
            </Button>
            <Button variant="ghost" fullWidth onClick={onListo}>
              Cancelar
            </Button>
          </>
        )
      }
    >
      <div className="flex flex-col gap-3">
        <p>Solo se pueden borrar las categorías que no tienen gastos cargados.</p>
        <AvisoError>{error}</AvisoError>
      </div>
    </Modal>
  )
}
