import { CalendarPlus, ChevronRight, MessageCircle, Pencil, UserX } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { esApiError } from '../../api/errors'
import type { FichaClienteResponse, TurnoHistorialResponse } from '../../api/types'
import { AvisoError } from '../../components/compartidos/AvisoError'
import { ErrorDeCarga } from '../../components/compartidos/ErrorDeCarga'
import {
  Avatar,
  Button,
  buttonClassName,
  Caption,
  Card,
  Chip,
  EmptyState,
  ICON_PROPS,
  Label,
  Modal,
  Spinner,
  useToast,
} from '../../components/ui'
import { partesEnZona } from '../../lib/fechasEnZona'
import { formatoPrecio } from '../../lib/formatoPrecio'
import { claseFila, linkTexto } from '../../lib/estilos'
import { textoFecha } from '../../lib/textoFechas'
import { linkWhatsApp } from '../../lib/whatsapp'
import { ZONA_POR_DEFECTO } from '../../lib/zonasHorarias'
import {
  idDeRuta,
  mensajeWhatsAppCliente,
  proximoTurno,
  textoCantidadVisitas,
  textoDesde,
  ultimosCortes,
} from './clientes'
import {
  useBarberia,
  useDarDeBajaCliente,
  useFichaCliente,
  useHistorialCliente,
  useReactivarCliente,
} from './consultas'
import { ModalCliente } from './FormularioCliente'
import { NotasCliente } from './NotasCliente'
import { PantallaPanel } from './PantallaPanel'

const MENSAJE_GENERICO = 'No pudimos guardar el cambio. Probá de nuevo.'

/** Ficha del cliente (B9): datos, resumen, próximo turno, notas, últimos cortes y baja. */
export function FichaClientePage() {
  const id = idDeRuta(useParams().id)
  if (id === null) {
    return (
      <PantallaPanel titulo="Ficha del cliente" volverA="/panel/clientes">
        <ClienteNoEncontrado />
      </PantallaPanel>
    )
  }
  return <Ficha id={id} />
}

/** 404: la ficha no existe o es de otra barbería (el backend no distingue). */
export function ClienteNoEncontrado() {
  return (
    <EmptyState
      icon={<UserX {...ICON_PROPS} aria-hidden />}
      title="No encontramos ese cliente"
      text="Puede que el link esté mal o que la ficha no sea de tu barbería."
      action={
        <Link to="/panel/clientes" className={buttonClassName('secondary')}>
          Ir a mis clientes
        </Link>
      }
    />
  )
}

function Ficha({ id }: { id: number }) {
  const ficha = useFichaCliente(id)
  const [editando, setEditando] = useState(false)

  return (
    <PantallaPanel
      titulo="Ficha del cliente"
      bajada={ficha.data ? `Todo sobre ${ficha.data.nombre}` : undefined}
      volverA="/panel/clientes"
    >
      {ficha.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner size={28} />
        </div>
      ) : ficha.isError ? (
        esApiError(ficha.error) && ficha.error.status === 404 ? (
          <ClienteNoEncontrado />
        ) : (
          <ErrorDeCarga error={ficha.error} onReintentar={() => void ficha.refetch()} />
        )
      ) : (
        <>
          <ContenidoFicha cliente={ficha.data} onEditar={() => setEditando(true)} />
          <ModalCliente
            open={editando}
            cliente={ficha.data}
            onClose={() => setEditando(false)}
            onGuardado={() => setEditando(false)}
          />
        </>
      )}
    </PantallaPanel>
  )
}

function ContenidoFicha({ cliente, onEditar }: { cliente: FichaClienteResponse; onEditar: () => void }) {
  const barberia = useBarberia()
  const zona = barberia.data?.zonaHoraria ?? ZONA_POR_DEFECTO
  const { resumen } = cliente
  const whatsapp = barberia.data
    ? linkWhatsApp(cliente.telefono, mensajeWhatsAppCliente(cliente.nombre, barberia.data.nombre))
    : null

  return (
    <>
      <Card className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <Avatar name={cliente.nombre} size="lg" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h2 className="truncate text-lg font-bold">{cliente.nombre}</h2>
            {cliente.telefono && <span className="truncate text-texto-suave">{cliente.telefono}</span>}
            <Caption>
              {textoCantidadVisitas(resumen.turnosCompletados)} · {textoDesde(cliente.creadoEn, zona)}
            </Caption>
          </div>
          <Button
            variant="ghost"
            className="-mt-1 -mr-2 shrink-0"
            iconLeft={<Pencil {...ICON_PROPS} size={18} aria-hidden />}
            onClick={onEditar}
          >
            Editar
          </Button>
        </div>
        {!cliente.activo && (
          <Chip variant="aviso" className="self-start">
            Dado de baja
          </Chip>
        )}
        {(whatsapp || cliente.activo) && (
          <div className="grid grid-cols-2 gap-2">
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClassName('secondary', true, whatsapp && cliente.activo ? '' : 'col-span-2')}
              >
                <MessageCircle {...ICON_PROPS} size={18} aria-hidden />
                WhatsApp
              </a>
            )}
            {cliente.activo && (
              <Link
                to={`/panel/agenda/nuevo?cliente=${cliente.id}`}
                className={buttonClassName('primary', true, whatsapp ? '' : 'col-span-2')}
              >
                <CalendarPlus {...ICON_PROPS} size={18} aria-hidden />
                Reservar turno
              </Link>
            )}
          </div>
        )}
      </Card>

      <dl className="grid grid-cols-3 gap-2">
        <Dato titulo="Cortes" valor={String(resumen.turnosCompletados)} />
        <Dato titulo="Gastó" valor={formatoPrecio(resumen.totalGastado)} />
        <Dato
          titulo="Último"
          valor={resumen.ultimaVisita ? textoFecha(partesEnZona(resumen.ultimaVisita, zona)) : '—'}
        />
      </dl>

      <Turnos clienteId={cliente.id} zona={zona} />

      <NotasCliente cliente={cliente} />

      <BajaCliente cliente={cliente} />
    </>
  )
}

function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <Card padding="sm" className="flex min-w-0 flex-col gap-1">
      <dt className="text-detalle">{titulo}</dt>
      <dd className="truncate font-titulo text-lg font-bold">{valor}</dd>
    </Card>
  )
}

/** Fecha y hora de un turno: "lun 15 dic, 10:00". */
function cuando(turno: TurnoHistorialResponse, zona: string) {
  const p = partesEnZona(turno.inicio, zona)
  return `${textoFecha(p)}, ${p.hora}`
}

/** Próximo turno y últimos cortes, de la primera página del historial. */
function Turnos({ clienteId, zona }: { clienteId: number; zona: string }) {
  const historial = useHistorialCliente(clienteId)

  if (historial.isPending) {
    return (
      <div className="flex justify-center py-4">
        <Spinner size={22} />
      </div>
    )
  }
  if (historial.isError) {
    return <ErrorDeCarga error={historial.error} onReintentar={() => void historial.refetch()} />
  }

  const turnos = historial.data.pages[0]?.contenido ?? []
  const proximo = proximoTurno(turnos, new Date())
  const cortes = ultimosCortes(turnos)

  return (
    <>
      {proximo && (
        <section className="flex flex-col gap-2">
          <Label as="h2">Próximo turno</Label>
          <Card padding="none">
            <Link
              to={`/panel/agenda?dia=${partesEnZona(proximo.inicio, zona).fecha}`}
              className={claseFila}
              aria-label={`Próximo turno: ${proximo.servicio.nombre}, ${cuando(proximo, zona)}`}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold text-texto">{cuando(proximo, zona)}</span>
                <span className="truncate text-detalle">
                  {proximo.servicio.nombre} · {proximo.servicio.duracionMin} min
                </span>
              </span>
              <ChevronRight {...ICON_PROPS} aria-hidden className="shrink-0 text-apagado" />
            </Link>
          </Card>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <Label as="h2">Últimos cortes</Label>
        {cortes.length === 0 ? (
          <Caption>Todavía no tiene cortes completados.</Caption>
        ) : (
          <ul className="flex flex-wrap gap-2" aria-label="Últimos cortes">
            {cortes.map((turno) => (
              <li key={turno.id}>
                <Chip>
                  {textoFecha(partesEnZona(turno.inicio, zona))} · {turno.servicio.nombre}
                </Chip>
              </li>
            ))}
          </ul>
        )}
        {turnos.length > 0 && (
          <Link to={`/panel/clientes/${clienteId}/historial`} className={`${linkTexto} self-start`}>
            Ver historial
          </Link>
        )}
      </section>
    </>
  )
}

/** "Eliminar cliente" (baja lógica, con confirmación) o "Reactivar" si ya está dado de baja. */
function BajaCliente({ cliente }: { cliente: FichaClienteResponse }) {
  const { toast } = useToast()
  const navigate = useNavigate()
  const baja = useDarDeBajaCliente()
  const reactivar = useReactivarCliente()
  const [confirmando, setConfirmando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function darDeBaja() {
    setError(null)
    try {
      await baja.mutateAsync(cliente.id)
      toast({ tipo: 'exito', mensaje: `Eliminamos a ${cliente.nombre} de tus clientes` })
      navigate('/panel/clientes')
    } catch (e) {
      setError(esApiError(e) ? e.detail : MENSAJE_GENERICO)
    }
  }

  async function volverAActivar() {
    try {
      await reactivar.mutateAsync(cliente.id)
      toast({ tipo: 'exito', mensaje: `${cliente.nombre} vuelve a estar en tus clientes` })
    } catch (e) {
      toast({ tipo: 'error', mensaje: esApiError(e) ? e.detail : MENSAJE_GENERICO })
    }
  }

  if (!cliente.activo) {
    return (
      <Button
        variant="secondary"
        fullWidth
        loading={reactivar.isPending}
        onClick={() => void volverAActivar()}
      >
        Reactivar cliente
      </Button>
    )
  }

  return (
    <>
      <Button variant="ghost" fullWidth className="text-aviso!" onClick={() => setConfirmando(true)}>
        Eliminar cliente
      </Button>
      <Modal
        open={confirmando}
        onClose={() => setConfirmando(false)}
        title={`¿Eliminar a ${cliente.nombre}?`}
        footer={
          <>
            <Button
              variant="secondary"
              fullWidth
              className="text-aviso!"
              loading={baja.isPending}
              onClick={() => void darDeBaja()}
            >
              Sí, eliminar
            </Button>
            <Button variant="ghost" fullWidth onClick={() => setConfirmando(false)}>
              Cancelar
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p>
            Deja de aparecer en tu lista y en la búsqueda. Su historial queda guardado y lo podés reactivar
            cuando quieras.
          </p>
          <AvisoError>{error}</AvisoError>
        </div>
      </Modal>
    </>
  )
}
