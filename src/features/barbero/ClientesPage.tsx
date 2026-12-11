import { ChevronRight, Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { esApiError } from '../../api/errors'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import {
  Avatar,
  Button,
  Caption,
  Card,
  EmptyState,
  ICON_PROPS,
  Label,
  Spinner,
  TextField,
} from '../../components/ui'
import { claseFila, linkTexto } from '../../lib/estilos'
import { useValorDiferido } from '../../lib/useValorDiferido'
import { ZONA_POR_DEFECTO } from '../../lib/zonasHorarias'
import { textoVisitas } from './clientes'
import { BUSQUEDA_MIN, useBarberia, useBuscarClientes, useClientes } from './consultas'
import { ModalCliente } from './FormularioCliente'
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
      titulo={activos ? 'Mis clientes' : 'Clientes dados de baja'}
      volverA={activos ? undefined : '/panel/clientes'}
    >
      {activos && (
        <>
          <Button fullWidth iconLeft={<Plus {...ICON_PROPS} aria-hidden />} onClick={() => setNuevo(true)}>
            Nuevo cliente
          </Button>
          <TextField
            label="Buscar cliente"
            type="search"
            placeholder="Buscar por nombre o teléfono"
            autoComplete="off"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </>
      )}

      {buscando ? (
        <ResultadosBusqueda diferido={diferido} />
      ) : (
        <ListaClientes activos={activos} onNuevo={() => setNuevo(true)} />
      )}

      {!buscando && (
        <Link to={activos ? '/panel/clientes?activos=false' : '/panel/clientes'} className={linkTexto}>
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
        icon={<Users {...ICON_PROPS} aria-hidden />}
        title="Todavía no tenés clientes"
        text="Se suman solos cuando te reservan o cargás un turno. También podés cargar uno ahora."
        action={
          <Button iconLeft={<Plus {...ICON_PROPS} aria-hidden />} onClick={onNuevo}>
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
        <Card className="flex flex-col gap-1">
          <span className="font-titulo text-titulo leading-none font-bold">{total}</span>
          <Caption>Clientes totales</Caption>
        </Card>
      )}
      <Label as="h2">{activos ? 'Todos los clientes' : 'Dados de baja'}</Label>
      <Card padding="none">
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
    <Card padding="none">
      <ul className="divide-y divide-borde" aria-label="Clientes encontrados">
        {busqueda.data.map((cliente) => (
          <FilaCliente key={cliente.id} id={cliente.id} nombre={cliente.nombre} detalle={cliente.telefono} />
        ))}
      </ul>
    </Card>
  )
}

function FilaCliente({ id, nombre, detalle }: { id: number; nombre: string; detalle: string | null }) {
  return (
    <li>
      <Link to={`/panel/clientes/${id}`} className={claseFila}>
        <Avatar name={nombre} size="sm" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold text-texto">{nombre}</span>
          {detalle && <span className="truncate text-detalle">{detalle}</span>}
        </span>
        <ChevronRight {...ICON_PROPS} aria-hidden className="shrink-0 text-apagado" />
      </Link>
    </li>
  )
}
