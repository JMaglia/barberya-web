import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router'
import { AppShell, buttonClassName } from '../../components/ui'
import { ACTUALIZACION } from './textosLegales'

/** Estructura de /terminos y /privacidad: título, fecha, el texto y la vuelta al inicio. */
export function PaginaLegal({ titulo, children }: { titulo: string; children: ReactNode }) {
  // Al abrir /terminos#clientes el navegador busca la parte antes de que la pantalla esté cargada.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (id) document.getElementById(id)?.scrollIntoView?.()
  }, [])

  return (
    <AppShell variant="page">
      <article className="mx-auto flex w-full max-w-[760px] flex-col gap-8 py-5 lg:py-10">
        <header className="flex flex-col gap-2">
          <h1 className="text-titulo lg:text-titulo-grande">{titulo}</h1>
          <p className="text-detalle">{ACTUALIZACION}</p>
        </header>
        {children}
        <Link to="/" className={buttonClassName('secondary', false, 'self-start')}>
          Volver al inicio
        </Link>
      </article>
    </AppShell>
  )
}
