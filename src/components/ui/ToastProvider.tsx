import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { cx } from './cx'
import { ICON_PROPS } from './icons'
import { ToastContext, type ToastInput, type ToastTipo } from './ToastContext'

/** Tiempo que queda visible cada aviso. */
export const TOAST_DURACION_MS = 4000

type Aviso = { id: number; tipo: ToastTipo; mensaje: string }

const iconos: Record<ToastTipo, ReactNode> = {
  exito: <CircleCheck {...ICON_PROPS} aria-hidden className="shrink-0 text-disponible" />,
  error: <CircleAlert {...ICON_PROPS} aria-hidden className="shrink-0 text-aviso" />,
  info: <Info {...ICON_PROPS} aria-hidden className="shrink-0 text-texto" />,
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([])
  const proximoId = useRef(0)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

  const cerrar = useCallback((id: number) => {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
    setAvisos((lista) => lista.filter((a) => a.id !== id))
  }, [])

  const toast = useCallback(
    ({ tipo = 'info', mensaje }: ToastInput) => {
      const id = ++proximoId.current
      setAvisos((lista) => [...lista, { id, tipo, mensaje }])
      timers.current.set(
        id,
        setTimeout(() => cerrar(id), TOAST_DURACION_MS),
      )
    },
    [cerrar],
  )

  useEffect(() => {
    const pendientes = timers.current
    return () => pendientes.forEach(clearTimeout)
  }, [])

  const valor = useMemo(() => ({ toast }), [toast])

  return (
    <ToastContext value={valor}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 mx-auto flex w-full max-w-[480px] flex-col gap-2 px-5 pt-[max(16px,env(safe-area-inset-top))]"
      >
        {avisos.map((a) => (
          <div
            key={a.id}
            role={a.tipo === 'error' ? 'alert' : 'status'}
            className={cx(
              'pointer-events-auto flex items-center gap-3 rounded-tarjeta border border-borde bg-superficie-solida',
              'py-3 pr-2 pl-4 text-[15px] font-medium text-texto',
            )}
          >
            {iconos[a.tipo]}
            <p className="flex-1">{a.mensaje}</p>
            <button
              type="button"
              onClick={() => cerrar(a.id)}
              aria-label="Cerrar aviso"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-apagado hover:bg-neutro-bg focus-visible:outline-2 focus-visible:outline-texto"
            >
              <X size={18} strokeWidth={1.8} aria-hidden />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  )
}
