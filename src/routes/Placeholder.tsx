import type { ReactNode } from 'react'

/** Pantalla provisoria: solo título. Se reemplaza por la real en los PRs siguientes. */
export function Placeholder({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <section className="space-y-2 p-6">
      <h1 className="text-2xl font-semibold text-acento">{titulo}</h1>
      {children}
    </section>
  )
}
