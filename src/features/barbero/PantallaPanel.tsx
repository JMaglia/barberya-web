import type { ReactNode } from 'react'
import { AppHeader, Caption } from '../../components/ui'

type PantallaPanelProps = {
  titulo: string
  /** Bajada debajo del título (ej. "Cómo te reservan tus clientes"). */
  bajada?: string
  /** Ruta del botón atrás. Sin ella, no hay botón. */
  volverA?: string
  children: ReactNode
}

/** Columna de 480px de las pantallas del panel, con encabezado (atrás + título). */
export function PantallaPanel({ titulo, bajada, volverA, children }: PantallaPanelProps) {
  return (
    <section className="mx-auto flex max-w-[480px] flex-col gap-4 px-5 pt-4 pb-8">
      <div>
        <AppHeader title={titulo} backTo={volverA} />
        {bajada && <Caption className="-mt-2">{bajada}</Caption>}
      </div>
      {children}
    </section>
  )
}
