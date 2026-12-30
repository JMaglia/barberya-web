import { Check, Copy, EllipsisVertical, Share, Smartphone, SquarePlus, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useAgregarAInicio, type CasoInicio } from '../../lib/agregarAInicio'
import { Button, Caption, ICON_PROPS, Modal } from '../ui'

type GuiaInicioModalProps = {
  open: boolean
  onClose: () => void
  /** Pantalla del link para copiar desde un navegador interno: `/panel` o `/mis-turnos`, así cada uno cae en su login. */
  ruta: string
}

/** Cómo agregar BarberYA a la pantalla de inicio, según el dispositivo. */
export function GuiaInicioModal({ open, onClose, ruta }: GuiaInicioModalProps) {
  const { caso, agregar } = useAgregarAInicio()
  return (
    <Modal open={open} onClose={onClose} title="Agregar a inicio">
      <Contenido caso={caso} agregar={agregar} onClose={onClose} ruta={ruta} />
    </Modal>
  )
}

type ContenidoProps = Pick<GuiaInicioModalProps, 'onClose' | 'ruta'> & {
  caso: CasoInicio
  agregar: () => Promise<boolean>
}

function Contenido({ caso, agregar, onClose, ruta }: ContenidoProps) {
  switch (caso) {
    case 'prompt':
      return <ConPrompt agregar={agregar} onClose={onClose} />
    case 'android':
      return (
        <Pasos>
          <Paso numero={1} Icono={EllipsisVertical}>
            Tocá el menú <Fuerte>⋮</Fuerte> del navegador.
          </Paso>
          <Paso numero={2} Icono={SquarePlus}>
            Elegí <Fuerte>“Agregar a pantalla principal”</Fuerte> o <Fuerte>“Instalar app”</Fuerte>.
          </Paso>
        </Pasos>
      )
    case 'ios':
      return (
        <Pasos>
          <Paso numero={1} Icono={Share}>
            Tocá <Fuerte>Compartir</Fuerte>. Puede estar dentro de los tres puntitos.
          </Paso>
          <Paso numero={2} Icono={SquarePlus}>
            Elegí <Fuerte>“Agregar a inicio”</Fuerte>.
          </Paso>
          <Paso numero={3} Icono={Check}>
            Tocá <Fuerte>“Agregar”</Fuerte>.
          </Paso>
        </Pasos>
      )
    case 'navegador-interno':
      return <DesdeNavegadorInterno ruta={ruta} />
    case 'compu':
      return (
        <div className="flex items-center gap-3">
          <Smartphone {...ICON_PROPS} aria-hidden className="shrink-0 text-apagado" />
          <p>Abrí BarberYA desde el celular para agregarla a tu pantalla de inicio.</p>
        </div>
      )
    case 'agregada':
      return <p>Ya tenés BarberYA en tu pantalla de inicio.</p>
  }
}

function ConPrompt({ agregar, onClose }: Pick<ContenidoProps, 'agregar' | 'onClose'>) {
  const [esperando, setEsperando] = useState(false)

  async function alAgregar() {
    setEsperando(true)
    // Si no se pudo mostrar, la guía sigue abierta con los pasos a mano.
    if (await agregar()) onClose()
    setEsperando(false)
  }

  return (
    <div className="flex flex-col gap-4">
      <p>Si Chrome te pregunta si querés instalarla, aceptá: es solo el ícono en tu inicio.</p>
      <Button fullWidth loading={esperando} onClick={() => void alAgregar()}>
        Agregar
      </Button>
    </div>
  )
}

function DesdeNavegadorInterno({ ruta }: { ruta: string }) {
  const [copiado, setCopiado] = useState<boolean | null>(null)
  const link = `${window.location.origin}${ruta}`

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link)
      setCopiado(true)
    } catch {
      setCopiado(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Pasos>
        <Paso numero={1} Icono={Copy}>
          Copiá el link de BarberYA.
        </Paso>
        <Paso numero={2} Icono={Smartphone}>
          Abrilo en <Fuerte>Chrome</Fuerte> o <Fuerte>Safari</Fuerte> y agregala desde ahí.
        </Paso>
      </Pasos>
      <p className="rounded-swatch border border-borde bg-neutro-bg px-4 py-3 text-[15px] break-all text-texto select-all">
        {link}
      </p>
      <Button
        variant="secondary"
        fullWidth
        iconLeft={<Copy {...ICON_PROPS} aria-hidden />}
        onClick={() => void copiar()}
      >
        Copiar link
      </Button>
      {/* Adentro y no con un toast: el modal lo taparía. */}
      <div role="status" className="text-center empty:hidden">
        {copiado !== null && (
          <Caption>
            {copiado ? 'Link copiado' : 'No pudimos copiarlo. Mantené apretado el link para copiarlo a mano.'}
          </Caption>
        )}
      </div>
    </div>
  )
}

function Pasos({ children }: { children: ReactNode }) {
  return <ol className="flex flex-col gap-4">{children}</ol>
}

function Paso({ numero, Icono, children }: { numero: number; Icono: LucideIcon; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <span
        aria-hidden
        className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-borde bg-neutro-bg text-[13px] font-bold text-apagado"
      >
        {numero}
      </span>
      <p className="min-w-0 flex-1">{children}</p>
      <Icono {...ICON_PROPS} aria-hidden className="shrink-0 text-apagado" />
    </li>
  )
}

function Fuerte({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-texto">{children}</strong>
}
