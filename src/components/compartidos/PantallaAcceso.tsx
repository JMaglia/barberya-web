import type { ReactNode } from 'react'

type PantallaAccesoProps = {
  titulo: string
  /** Texto debajo del título. */
  bajada?: ReactNode
  /** Arriba del título (ej. <Steps /> o un ícono). */
  encabezado?: ReactNode
  children: ReactNode
}

/** Estructura de las pantallas de acceso y alta: columna de 480px, título grande y el contenido abajo. */
export function PantallaAcceso({ titulo, bajada, encabezado, children }: PantallaAccesoProps) {
  return (
    <section className="mx-auto flex w-full max-w-[480px] flex-col gap-6 px-5 py-8">
      <div className="flex flex-col gap-2">
        {encabezado}
        <h1 className="font-titulo text-titulo leading-tight font-bold">{titulo}</h1>
        {bajada && <p className="text-[15px] text-texto-suave">{bajada}</p>}
      </div>
      {children}
    </section>
  )
}
