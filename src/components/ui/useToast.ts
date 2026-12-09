import { useContext } from 'react'
import { ToastContext } from './ToastContext'

/** const { toast } = useToast(); toast({ tipo: 'exito', mensaje: 'Turno reservado' }) */
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast va dentro de un ToastProvider')
  return ctx
}
