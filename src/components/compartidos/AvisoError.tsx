import { Children, type ReactNode } from 'react'

/** Error general de un formulario (el `root` de react-hook-form). Se anuncia al aparecer. */
export function AvisoError({ children }: { children?: ReactNode }) {
  // Con varios hijos, `children` es un array aunque estén todos vacíos: se mira si alguno tiene contenido.
  if (Children.toArray(children).every((hijo) => hijo === '')) return null
  return (
    <div role="alert" className="rounded-swatch bg-aviso-bg px-4 py-3 text-[15px] font-medium text-aviso">
      {children}
    </div>
  )
}
