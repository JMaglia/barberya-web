import { UserX } from 'lucide-react'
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
  cx,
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
import {
  IconoAgenda,
  IconoChevronDerecha,
  IconoEditar,
  IconoEliminar,
  IconoWhatsapp,
} from './iconos'
import { Mosaico } from './Mosaico'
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
      acciones={
        ficha.isSuccess && (
          <Button
            variant="secondary"
            className="min-h-10! px-3.5! text-sm!"
            iconLeft={<IconoEditar size={16} />}
            onClick={() => setEditando(true)}
          >
            Editar
          </Button>
        )
      }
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
          <ContenidoFicha cliente={ficha.data} />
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

function ContenidoFicha({ cliente }: { cliente: FichaClienteResponse }) {
  const barberia = useBarberia()
  const zona = barberia.data?.zonaHoraria ?? ZONA_POR_DEFECTO
  const { resumen } = cliente
  const whatsapp = barberia.data
    ? linkWhatsApp(cliente.telefono, mensajeWhatsAppCliente(cliente.nombre, barberia.data.nombre))
    : null

  return (
    <>
      <Card padding="none" className="flex flex-col gap-4 p-[18px]">
        <div className="flex items-center gap-3.5">
          <Avatar name={cliente.nombre} size="lg" tone="neutro" className="size-14! text-lg!" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h2 className="truncate text-xl leading-tight font-bold">{cliente.nombre}</h2>
            {cliente.telefono && <span className="truncate text-sm text-texto-suave">{cliente.telefono}</span>}
            <span className="text-xs text-apagado">
              {textoCantidadVisitas(resumen.turnosCompletados)} · {textoDesde(cliente.creadoEn, zona)}
            </span>
          </div>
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
                className={buttonClassName(
                  'secondary',
                  true,
                  cx('px-3!', whatsapp && cliente.activo ? '' : 'col-span-2'),
                )}
              >
                <IconoWhatsapp size={18} className="shrink-0" />
                WhatsApp
              </a>
            )}
            {cliente.activo && (
              <Link
                to={`/panel/agenda/nuevo?cliente=${cliente.id}`}
                className={buttonClassName(
                  'primary',
                  true,
                  cx('min-h-[50px]! px-3! text-[15px]!', whatsapp ? '' : 'col-span-2'),
                )}
              >
                <IconoAgenda size={18} className="shrink-0" />
                Reservar turno
              </Link>
            )}
          </div>
        )}
      </Card>

      <Card padding="none">
        <dl className="grid grid-cols-3 divide-x divide-borde">
          <Dato titulo="Cortes" valor={String(resumen.turnosCompletados)} />
          <Dato titulo="Gastó" valor={formatoPrecio(resumen.totalGastado)} />
          <Dato
            titulo="Último"
            valor={resumen.ultimaVisita ? textoFecha(partesEnZona(resumen.ultimaVisita, zona)) : '—'}
          />
        </dl>
      </Card>

      <Turnos clienteId={cliente.id} zona={zona} />

      <Card padding="none" className="p-[18px]">
        <NotasCliente cliente={cliente} />
      </Card>

      <BajaCliente cliente={cliente} />
    </>
  )
}

function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 px-3 py-3.5">
      <dt className="text-etiqueta">{titulo}</dt>
      <dd className="truncate font-titulo text-[22px] leading-none font-bold">{valor}</dd>
    </div>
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
        <Card padding="none" className="overflow-hidden">
          <Link
            to={`/panel/agenda?dia=${partesEnZona(proximo.inicio, zona).fecha}`}
            className={cx(claseFila, 'min-h-[68px]! gap-3! px-[18px]!')}
            aria-label={`Próximo turno: ${proximo.servicio.nombre}, ${cuando(proximo, zona)}`}
          >
            <Mosaico className="size-10 bg-neutro-bg text-crema">
              <IconoAgenda />
            </Mosaico>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <Label as="span">Próximo turno</Label>
              <span className="truncate text-[15px] font-semibold text-texto">{cuando(proximo, zona)}</span>
              <span className="truncate text-xs text-apagado">
                {proximo.servicio.nombre} · {proximo.servicio.duracionMin} min
              </span>
            </span>
            <IconoChevronDerecha size={16} className="shrink-0 text-apagado" />
          </Link>
        </Card>
      )}

      <Card padding="none" className="flex flex-col gap-3 p-[18px]">
        <div className="flex items-center justify-between gap-3">
          <Label as="h2">Últimos cortes</Label>
          {turnos.length > 0 && (
            <Link
              to={`/panel/clientes/${clienteId}/historial`}
              className={cx(linkTexto, 'inline-flex items-center gap-0.5 text-[13px]')}
            >
              Ver historial
              <IconoChevronDerecha size={16} />
            </Link>
          )}
        </div>
        {cortes.length === 0 ? (
          <Caption>Todavía no tiene cortes completados.</Caption>
        ) : (
          <ul className="grid grid-cols-3 gap-2" aria-label="Últimos cortes">
            {cortes.map((turno) => (
              <li key={turno.id} className="flex min-w-0 flex-col gap-0.5 rounded-xl bg-neutro-bg/50 px-2.5 py-2">
                <span className="truncate text-[13px] font-bold text-texto">
                  {textoFecha(partesEnZona(turno.inicio, zona))}
                </span>
                <span className="sr-only"> · </span>
                <span className="truncate text-[11px] text-apagado">{turno.servicio.nombre}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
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
      <Button
        variant="ghost"
        fullWidth
        className="text-aviso!"
        iconLeft={<IconoEliminar size={18} />}
        onClick={() => setConfirmando(true)}
      >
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
