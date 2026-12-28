import type { ReactNode } from 'react'
import { CLASE_TARJETA_COMPU } from '../../lib/estilos'
import { cx } from '../ui'

type PantallaAccesoProps = {
  titulo: string
  /** Texto debajo del título. */
  bajada?: ReactNode
  /** Arriba del título (ej. <Steps /> o un ícono). */
  encabezado?: ReactNode
  /**
   * Desde lg: `tarjeta`, el contenido en una tarjeta centrada; `amplia`, 720px con el título centrado. Sin esto (el
   * panel), la misma columna que en el celular.
   */
  enCompu?: 'tarjeta' | 'amplia'
  children: ReactNode
}

/** Estructura de las pantallas de acceso y alta: columna de 480px, título grande y el contenido abajo. */
export function PantallaAcceso({ titulo, bajada, encabezado, enCompu, children }: PantallaAccesoProps) {
  const amplia = enCompu === 'amplia'
  return (
    <section
      className={cx(
        'mx-auto flex w-full max-w-[480px] flex-col gap-6 px-5 py-8',
        enCompu === 'tarjeta' && CLASE_TARJETA_COMPU,
        amplia && 'lg:max-w-[768px] lg:gap-8 lg:px-6 lg:pt-20',
      )}
    >
      <div className={cx('flex flex-col gap-2', amplia && 'lg:text-center')}>
        {encabezado}
        <h1
          className={cx('font-titulo text-titulo leading-tight font-bold', amplia && 'lg:text-titulo-grande')}
        >
          {titulo}
        </h1>
        {bajada && <p className="text-[15px] text-texto-suave">{bajada}</p>}
      </div>
      {children}
    </section>
  )
}
