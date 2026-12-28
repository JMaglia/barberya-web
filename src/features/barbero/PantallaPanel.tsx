import type { ReactNode } from 'react'
import { AppHeader, cx } from '../../components/ui'
import { ANCHO_PANEL, TITULO_PANEL_COMPU } from '../../lib/estilos'

type PantallaPanelProps = {
  titulo: string
  /** Bajada debajo del título (ej. "Cómo te reservan tus clientes"). */
  bajada?: string
  /** Ruta del botón atrás. Sin ella, no hay botón. */
  volverA?: string
  /** Botones a la derecha del título. */
  acciones?: ReactNode
  /** Ancho máximo en compu: 1120px, 760px o 640px (por defecto: formularios, fichas y listas simples). */
  ancho?: keyof typeof ANCHO_PANEL
  className?: string
  children?: ReactNode
}

/** Una pantalla del panel con su título (y "Volver" en las internas). Los márgenes son de PanelLayout. */
export function PantallaPanel({
  titulo,
  bajada,
  volverA,
  acciones,
  ancho = 'angosto',
  className,
  children,
}: PantallaPanelProps) {
  return (
    <section className={cx('flex flex-col gap-4', ANCHO_PANEL[ancho], className)}>
      <AppHeader
        title={titulo}
        titleClassName={TITULO_PANEL_COMPU}
        subtitle={bajada}
        backTo={volverA}
        backBordered
        actions={acciones}
      />
      {children}
    </section>
  )
}
