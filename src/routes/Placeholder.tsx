import type { ReactNode } from 'react'

/** Pantalla provisoria: solo título. Se reemplaza por la real en los PRs siguientes. */
export function Placeholder({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <section className="mx-auto max-w-[480px] space-y-3 px-5 py-8">
      <h1 className="text-titulo">{titulo}</h1>
      {children}
    </section>
  )
}
