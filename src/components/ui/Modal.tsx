import { X } from 'lucide-react'
import { useEffect, useId, useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { cx } from './cx'
import { ICON_PROPS } from './icons'

type ModalProps = {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  /** Botones de abajo (ej. Confirmar / Cancelar). */
  footer?: ReactNode
  className?: string
}

/**
 * Modal sobre <dialog> nativo: showModal() atrapa el foco y deja inerte el resto de la página.
 * En celular es un bottom sheet; desde 640px, centrado. Escape, la X y el click afuera cierran.
 */
export function Modal({ open, onClose, title, children, footer, className }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const idTitulo = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // Bloqueo del scroll de la página mientras está abierto.
  useEffect(() => {
    if (!open) return
    const html = document.documentElement
    const anterior = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      html.style.overflow = anterior
    }
  }, [open])

  function onKeyDown(e: KeyboardEvent<HTMLDialogElement>) {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    }
  }

  // El <dialog> no tiene padding: el contenido va en un div interno. Así, un click cuyo target es el propio
  // <dialog> solo puede venir del backdrop, y no del borde de adentro del modal.
  function onClick(e: MouseEvent<HTMLDialogElement>) {
    if (e.target === e.currentTarget) onClose()
  }

  return (
    <dialog
      ref={ref}
      aria-modal="true"
      aria-labelledby={idTitulo}
      onKeyDown={onKeyDown}
      onCancel={(e) => {
        // Escape o "atrás" del sistema: cerramos desde el estado de React, no el navegador.
        e.preventDefault()
        onClose()
      }}
      onClick={onClick}
      className={cx(
        'm-0 mt-auto w-full max-w-none p-0 text-texto backdrop:bg-velo',
        'rounded-t-tarjeta border border-b-0 border-borde bg-superficie-solida',
        'sm:m-auto sm:max-w-[480px] sm:rounded-tarjeta sm:border-b',
        className,
      )}
    >
      {open && (
        <div className="flex max-h-[85dvh] flex-col gap-4 overflow-y-auto p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:pb-5">
          <div className="flex items-start justify-between gap-3">
            <h2 id={idTitulo} className="text-[22px] leading-tight font-bold">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="-m-2 inline-flex size-10 shrink-0 items-center justify-center rounded-full text-apagado hover:bg-neutro-bg focus-visible:outline-2 focus-visible:outline-texto"
            >
              <X {...ICON_PROPS} aria-hidden />
            </button>
          </div>
          <div className="text-texto-suave">{children}</div>
          {footer && <div className="flex flex-col gap-2 pt-1">{footer}</div>}
        </div>
      )}
    </dialog>
  )
}
