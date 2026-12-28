import { inicialesDe } from './misTurnos'

/** Cuadrado con las iniciales de la barbería (todavía no hay logos). Decorativo: el nombre va al lado. */
export function InicialesBarberia({ nombre }: { nombre: string }) {
  return (
    <span
      aria-hidden
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-neutro-bg font-titulo text-[15px] font-bold"
    >
      {inicialesDe(nombre)}
    </span>
  )
}
