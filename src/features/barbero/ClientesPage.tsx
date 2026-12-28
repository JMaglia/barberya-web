import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { esApiError } from '../../api/errors'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import { Avatar, Button, Caption, Card, cx, EmptyState, Label, Spinner } from '../../components/ui'
import { claseFila, linkTexto } from '../../lib/estilos'
import { useValorDiferido } from '../../lib/useValorDiferido'
import { ZONA_POR_DEFECTO } from '../../lib/zonasHorarias'
import { CampoPastilla } from './CampoPastilla'
import { textoVisitas } from './clientes'
import { BUSQUEDA_MIN, useBarberia, useBuscarClientes, useClientes } from './consultas'
import { ModalCliente } from './FormularioCliente'
import { IconoBuscar, IconoChevronDerecha, IconoClientes, IconoNuevoCliente } from './iconos'
import { Mosaico } from './Mosaico'
import { PantallaPanel } from './PantallaPanel'

/**
 * Mis clientes (B6): buscador (por nombre o teléfono), total de clientes y la lista por nombre, de a páginas. Con
 * `?activos=false` muestra las fichas dadas de baja.
 */
export function ClientesPage() {
  const [params] = useSearchParams()
  const activos = params.get('activos') !== 'false'
  const navigate = useNavigate()
  const [texto, setTexto] = useState('')
  const [nuevo, setNuevo] = useState(false)
  // El debounce va acá, montado siempre: en ResultadosBusqueda arrancaría sin esperar al llegar a 2 caracteres.
  const diferido = useValorDiferido(texto.trim())
  // Con menos de 2 caracteres el backend no busca: se sigue viendo la lista.
  const buscando = activos && texto.trim().length >= BUSQUEDA_MIN

  return (
    <PantallaPanel
      ancho="ancho"
      titulo={activos ? 'Mis clientes' : 'Clientes dados de baja'}
      volverA={activos ? undefined : '/panel/clientes'}
      acciones={
        activos && (
          <Button
            className="min-h-11! px-4! text-sm!"
            iconLeft={<IconoNuevoCliente size={18} />}
            onClick={() => setNuevo(true)}
          >
            Nuevo cliente
          </Button>
        )
      }
    >
      {activos && (
        <CampoPastilla
          className="lg:max-w-[420px]"
          label="Buscar cliente"
          ocultarLabel
          type="search"
          placeholder="Buscar por nombre o teléfono"
          autoComplete="off"
          icono={<IconoBuscar />}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
      )}

      {buscando ? (
        <ResultadosBusqueda diferido={diferido} />
      ) : (
        <ListaClientes activos={activos} onNuevo={() => setNuevo(true)} />
      )}

      {!buscando && (
        <Link
          to={activos ? '/panel/clientes?activos=false' : '/panel/clientes'}
          className={cx(linkTexto, 'self-center text-sm lg:self-start')}
        >
          {activos ? 'Ver clientes dados de baja' : 'Volver a mis clientes'}
        </Link>
      )}

      <ModalCliente
        open={nuevo}
        cliente={null}
        onClose={() => setNuevo(false)}
        onGuardado={(ficha) => navigate(`/panel/clientes/${ficha.id}`)}
      />
    </PantallaPanel>
  )
}

function ListaClientes({ activos, onNuevo }: { activos: boolean; onNuevo: () => void }) {
  const clientes = useClientes(activos)
  const zona = useBarberia().data?.zonaHoraria ?? ZONA_POR_DEFECTO

  if (clientes.isPending) {
    return (
      <div className="flex justify-center py-10">
        <Spinner size={28} />
      </div>
    )
  }
  if (clientes.isError) {
    return <ErrorDeCarga error={clientes.error} onReintentar={() => void clientes.refetch()} />
  }

  const total = clientes.data.pages[0]?.totalElementos ?? 0
  if (total === 0) {
    return activos ? (
      <EmptyState
        icon={<IconoClientes />}
        title="Todavía no tenés clientes"
        text="Se suman solos cuando te reservan o cargás un turno. También podés cargar uno ahora."
        action={
          <Button iconLeft={<IconoNuevoCliente size={18} />} onClick={onNuevo}>
            Cargar cliente
          </Button>
        }
      />
    ) : (
      <EmptyState title="No hay clientes dados de baja" />
    )
  }

  const ahora = new Date()
  const filas = clientes.data.pages.flatMap((pagina) => pagina.contenido)
  return (
    <>
      {activos && (
        <div className="grid grid-cols-2 gap-2.5">
          {/* En compu, una línea de texto en lugar de la tarjeta. */}
          <Card
            padding="none"
            className="px-3.5 py-3 lg:flex lg:items-baseline lg:gap-1.5 lg:border-0 lg:bg-transparent lg:p-0"
          >
            <span className="flex items-center gap-2.5">
              <Mosaico className="size-[34px] bg-neutro-bg text-crema lg:hidden">
                <IconoClientes size={18} />
              </Mosaico>
              <span className="font-titulo text-[22px] leading-none font-bold lg:text-base">{total}</span>
            </span>
            <span className="mt-1.5 block text-xs text-apagado lg:mt-0 lg:text-sm lg:lowercase">
              Clientes totales
            </span>
          </Card>
        </div>
      )}
      <Label as="h2">{activos ? 'Todos los clientes' : 'Dados de baja'}</Label>
      <Card padding="none" className="overflow-hidden">
        <EncabezadoColumnas columnas={['Cliente', 'Visitas', 'Última visita']} />
        <ul className="divide-y divide-borde" aria-label="Clientes">
          {filas.map((cliente) => (
            <FilaCliente
              key={cliente.id}
              id={cliente.id}
              nombre={cliente.nombre}
              detalle={textoVisitas(cliente.turnosCompletados, cliente.ultimaVisita, ahora, zona)}
            />
          ))}
        </ul>
      </Card>
      {clientes.hasNextPage && (
        <Button
          variant="secondary"
          fullWidth
          loading={clientes.isFetchingNextPage}
          onClick={() => void clientes.fetchNextPage()}
        >
          Ver más
        </Button>
      )}
    </>
  )
}

/**
 * Con 2 o más caracteres, /clientes/buscar (hasta 10 fichas activas, solo nombre y teléfono). `diferido` es el texto
 * con debounce: mientras tiene menos de 2 caracteres no pide nada.
 */
function ResultadosBusqueda({ diferido }: { diferido: string }) {
  const busqueda = useBuscarClientes(diferido)

  if (busqueda.isError) {
    return (
      <AvisoError>
        {esApiError(busqueda.error) ? busqueda.error.detail : 'No pudimos buscar. Probá de nuevo.'}
      </AvisoError>
    )
  }
  if (!busqueda.data) {
    return (
      <div className="flex justify-center py-4">
        <Spinner size={22} />
      </div>
    )
  }
  if (busqueda.data.length === 0) return <Caption>No encontramos clientes con “{diferido}”.</Caption>
  return (
    <Card padding="none" className="overflow-hidden">
      <EncabezadoColumnas columnas={['Cliente', 'Celular']} />
      <ul className="divide-y divide-borde" aria-label="Clientes encontrados">
        {busqueda.data.map((cliente) => (
          <FilaCliente key={cliente.id} id={cliente.id} nombre={cliente.nombre} detalle={cliente.telefono} />
        ))}
      </ul>
    </Card>
  )
}

/** Compu: avatar, nombre, dos columnas de datos y la flecha. La comparten las filas y su encabezado. */
const columnasEnCompu = 'lg:grid lg:grid-cols-[36px_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_16px]'

/** Títulos de las columnas, solo en compu. Decorativo: cada fila ya se entiende sola ("10 visitas · hace 13 días"). */
function EncabezadoColumnas({ columnas: [primera, ...resto] }: { columnas: string[] }) {
  return (
    <div
      aria-hidden
      className={cx('hidden gap-3 border-b border-borde px-5 py-4 text-etiqueta', columnasEnCompu)}
    >
      <span className="col-span-2">{primera}</span>
      {resto.map((columna) => (
        <span key={columna}>{columna}</span>
      ))}
    </div>
  )
}

/** Una ficha: toda la fila es el link. En compu, cada parte de `detalle` ("10 visitas · hace 13 días") es una columna. */
function FilaCliente({ id, nombre, detalle }: { id: number; nombre: string; detalle: string | null }) {
  const [dato, segundo] = detalle?.split(' · ') ?? []
  return (
    <li>
      <Link
        to={`/panel/clientes/${id}`}
        className={cx(claseFila, 'min-h-[60px]! gap-2.5! px-3.5! lg:gap-3! lg:px-5!', columnasEnCompu)}
      >
        <Avatar name={nombre} size="sm" tone="neutro" className="text-xs!" />
        <span className="flex min-w-0 flex-1 flex-col lg:contents">
          <span className="truncate text-sm font-semibold text-texto lg:text-[15px]">{nombre}</span>
          {dato && (
            <span className="truncate text-xs text-apagado lg:contents">
              <span className={cx('lg:truncate lg:text-sm', segundo ? 'lg:text-texto' : 'lg:col-span-2')}>
                {dato}
              </span>
              {segundo && (
                <>
                  <span className="lg:hidden"> · </span>
                  <span className="lg:truncate lg:text-sm lg:first-letter:uppercase">{segundo}</span>
                </>
              )}
            </span>
          )}
        </span>
        <IconoChevronDerecha size={16} className="shrink-0 text-apagado lg:col-start-5" />
      </Link>
    </li>
  )
}
