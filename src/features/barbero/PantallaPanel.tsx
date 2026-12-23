import type { ReactNode } from 'react'
import { AppHeader } from '../../components/ui'

type PantallaPanelProps = {
  titulo: string
  /** Bajada debajo del título (ej. "Cómo te reservan tus clientes"). */
  bajada?: string
  /** Ruta del botón atrás. Sin ella, no hay botón. */
  volverA?: string
  /** Botones a la derecha del título. */
  acciones?: ReactNode
  children?: ReactNode
}

/** Una pantalla del panel con su título (y "Volver" en las internas). La columna y los márgenes son de PanelLayout. */
export function PantallaPanel({ titulo, bajada, volverA, acciones, children }: PantallaPanelProps) {
  return (
    <section className="flex flex-col gap-4">
      <AppHeader title={titulo} subtitle={bajada} backTo={volverA} backBordered actions={acciones} />
      {children}
    </section>
  )
}
