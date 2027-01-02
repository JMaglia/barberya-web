import { Copy, Link2, LogOut, Share2, X } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type RefObject } from 'react'
import { Link } from 'react-router'
import type { BarberiaResponse } from '../../api/types'
import { Avatar, Button, Caption, Card, cx, ICON_PROPS, Label } from '../../components/ui'
import { useEsCompu } from '../../lib/compu'
import { claseFila } from '../../lib/estilos'
import { useBarberia, useServicios, useSuscripcion } from './consultas'
import { ContenidoFila } from './ContenidoFila'
import { IconoChevronDerecha } from './iconos'
import { linkReservas, MENSAJE_NO_SE_COPIO } from './linkReservas'
import { LogoPanel } from './LogoPanel'
import { RUTA_SERVICIOS, SECCION_HISTORIA, SECCIONES_NEGOCIO } from './secciones'
import { resumenServicios } from './servicios'
import { resumenPlan, RUTA_PLAN } from './suscripcion'
import { useCerrarSesion } from './useCerrarSesion'

type MenuPanelProps = {
  abierto: boolean
  onCerrar: () => void
  /** Nombre del barbero. */
  nombre: string
  /** El botón que lo abrió: al cerrar, el foco vuelve ahí. */
  volverFocoA: RefObject<HTMLElement | null>
}

/**
 * Menú del panel: se abre desde la izquierda. Como Modal, usa <dialog> nativo: showModal() atrapa el foco y deja
 * inerte el resto. Se cierra con la X, Escape, tocando afuera, al navegar y al agrandar la ventana a compu.
 */
export function MenuPanel({ abierto, onCerrar, nombre, volverFocoA }: MenuPanelProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const compu = useEsCompu()

  // En compu está MenuLateral. No alcanza con ocultarlo: el <dialog> abierto dejaría inerte la página.
  useEffect(() => {
    if (abierto && compu) onCerrar()
  }, [abierto, compu, onCerrar])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (abierto && !dialog.open) dialog.showModal()
    if (!abierto && dialog.open) {
      dialog.close()
      // A mano: Safari no enfoca los botones al tocarlos, así que el <dialog> no sabe a cuál volver.
      volverFocoA.current?.focus()
    }
  }, [abierto, volverFocoA])

  // Bloqueo del scroll de la página mientras está abierto.
  useEffect(() => {
    if (!abierto) return
    const html = document.documentElement
    const anterior = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      html.style.overflow = anterior
    }
  }, [abierto])

  function onKeyDown(e: KeyboardEvent<HTMLDialogElement>) {
    if (e.key === 'Escape') {
      e.preventDefault()
      onCerrar()
    }
  }

  // El contenido ocupa todo el <dialog>: un click cuyo target es el propio <dialog> viene del fondo oscurecido.
  function onClick(e: MouseEvent<HTMLDialogElement>) {
    if (e.target === e.currentTarget) onCerrar()
  }

  return (
    <dialog
      ref={ref}
      aria-modal="true"
      aria-label="Menú"
      onKeyDown={onKeyDown}
      onCancel={(e) => {
        // Escape o "atrás" del sistema: se cierra desde el estado de React, no el navegador.
        e.preventDefault()
        onCerrar()
      }}
      onClick={onClick}
      className={cx(
        'm-0 h-dvh max-h-none w-[330px] max-w-[88vw] p-0 text-texto backdrop:bg-velo',
        'rounded-r-tarjeta border-r border-borde bg-superficie-solida',
      )}
    >
      {abierto && <ContenidoMenu nombre={nombre} onCerrar={onCerrar} />}
    </dialog>
  )
}

/** Se monta recién al abrir: con el menú cerrado no se pide nada a la API. */
function ContenidoMenu({ nombre, onCerrar }: Pick<MenuPanelProps, 'nombre' | 'onCerrar'>) {
  const barberia = useBarberia()
  const servicios = useServicios()
  const suscripcion = useSuscripcion()
  const { cerrarSesion, saliendo } = useCerrarSesion()
  const plan = suscripcion.data && resumenPlan(suscripcion.data)

  const negocio = SECCIONES_NEGOCIO.map(({ to, texto, enMenu }) => ({
    to,
    texto: enMenu.texto ?? texto,
    icono: enMenu.icono,
    detalle: to === RUTA_SERVICIOS ? resumenServicios(servicios.data) : undefined,
  }))

  return (
    <div
      className={cx(
        'flex h-full flex-col gap-4 overflow-y-auto overscroll-contain pr-4',
        'pt-[max(18px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] pl-[max(16px,env(safe-area-inset-left))]',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <LogoPanel onClick={onCerrar} />
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar"
          className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-apagado hover:bg-neutro-bg focus-visible:outline-2 focus-visible:outline-texto"
        >
          <X {...ICON_PROPS} aria-hidden />
        </button>
      </div>

      <div className="flex items-center gap-3">
        <Avatar name={nombre} tone="barbero" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{nombre}</p>
          {barberia.data && <Caption className="truncate">{barberia.data.nombre}</Caption>}
        </div>
      </div>

      <Card padding="none" className="shrink-0 overflow-hidden">
        <Link
          to={RUTA_PLAN}
          onClick={onCerrar}
          aria-label={plan && `${plan.titulo}, ${plan.detalle}`}
          className={claseFila}
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px] font-semibold">{plan?.titulo ?? 'Ver tu plan'}</span>
            {plan && <span className="text-detalle">{plan.detalle}</span>}
          </span>
          <IconoChevronDerecha size={16} className="shrink-0 text-apagado" />
        </Link>
      </Card>

      {barberia.data && <LinkDelMenu barberia={barberia.data} />}

      <nav aria-label="Mi negocio" className="flex flex-col gap-2">
        <Label as="h2">Mi negocio</Label>
        <Card padding="none" className="overflow-hidden">
          <ul className="divide-y divide-borde">
            {negocio.map(({ to, texto, icono, detalle }) => (
              <li key={to}>
                <Link to={to} onClick={onCerrar} aria-label={texto} className={claseFila}>
                  <ContenidoFila icono={icono} texto={texto} detalle={detalle} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </nav>

      <Card padding="none" className="shrink-0 overflow-hidden">
        <Link to={SECCION_HISTORIA.to} onClick={onCerrar} className={claseFila}>
          <ContenidoFila icono={SECCION_HISTORIA.Icono} texto={SECCION_HISTORIA.texto} />
        </Link>
      </Card>

      <Card padding="none" className="shrink-0 overflow-hidden">
        <button
          type="button"
          onClick={() => void cerrarSesion()}
          disabled={saliendo}
          className={`${claseFila} text-aviso`}
        >
          <LogOut {...ICON_PROPS} aria-hidden className="shrink-0" />
          <span className="flex-1 font-medium">Cerrar sesión</span>
        </button>
      </Card>
    </div>
  )
}

/** Cuánto se ve "Copiado" en el botón. */
const COPIADO_MS = 2500

/**
 * "Tu link de reservas". El resultado de copiar se avisa acá mismo: con el menú abierto, un toast quedaría tapado
 * por el fondo oscurecido.
 */
function LinkDelMenu({ barberia }: { barberia: BarberiaResponse }) {
  const { link, linkVisible, copiar, compartir, puedeCompartirNativo } = linkReservas(
    barberia.slug,
    barberia.nombre,
  )
  const [resultado, setResultado] = useState<'copiado' | 'error' | null>(null)

  useEffect(() => {
    if (resultado !== 'copiado') return
    const timer = setTimeout(() => setResultado(null), COPIADO_MS)
    return () => clearTimeout(timer)
  }, [resultado])

  async function alCopiar() {
    setResultado((await copiar()) ? 'copiado' : 'error')
  }

  const boton = 'min-h-11! px-3!'
  return (
    <section aria-label="Tu link de reservas" className="flex flex-col gap-2">
      <Label as="h2">Tu link de reservas</Label>
      <Card padding="sm" className="flex flex-col gap-3">
        <p className="flex items-center gap-2 text-[15px]">
          <Link2 {...ICON_PROPS} size={18} aria-hidden className="shrink-0 text-apagado" />
          <span className="min-w-0 truncate select-all" title={link}>
            {linkVisible}
          </span>
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            className={boton}
            onClick={() => void alCopiar()}
            iconLeft={<Copy {...ICON_PROPS} size={16} aria-hidden />}
          >
            {resultado === 'copiado' ? 'Copiado' : 'Copiar'}
          </Button>
          <Button
            variant="secondary"
            className={boton}
            // Sin Web Share (ej. escritorio), copia.
            onClick={() => void (puedeCompartirNativo ? compartir() : alCopiar())}
            iconLeft={<Share2 {...ICON_PROPS} size={16} aria-hidden />}
          >
            Compartir
          </Button>
        </div>
        <p role="status" className={resultado === 'error' ? 'text-[13px] text-aviso' : 'sr-only'}>
          {resultado === 'copiado' && 'Link copiado'}
          {resultado === 'error' && MENSAJE_NO_SE_COPIO}
        </p>
      </Card>
    </section>
  )
}
