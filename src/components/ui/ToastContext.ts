import { createContext } from 'react'

export type ToastTipo = 'exito' | 'error' | 'info'

export type ToastInput = { tipo?: ToastTipo; mensaje: string }

export type ToastContextValue = {
  /** Muestra un aviso que se cierra solo a los ~4 s. */
  toast: (aviso: ToastInput) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)
