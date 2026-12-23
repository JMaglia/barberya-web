import { cx } from '../../components/ui'

type PestanaTarjetaProps = { seleccionada: boolean; titulo: string; bajada?: string; onElegir: () => void }

/** Pestaña con forma de tarjeta (va en un `role="tablist"`): la elegida con el borde dorado, como lo seleccionado. */
export function PestanaTarjeta({ seleccionada, titulo, bajada, onElegir }: PestanaTarjetaProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={seleccionada}
      onClick={onElegir}
      className={cx(
        'flex min-h-14 flex-col justify-center gap-0.5 rounded-tarjeta border-2 px-4 py-2.5 text-left transition',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto',
        seleccionada ? 'border-oro bg-oro-sel-bg' : 'border-borde bg-superficie hover:bg-neutro-bg',
      )}
    >
      <span className="text-[15px] font-bold text-texto">{titulo}</span>
      {bajada && <span className="text-[11px] text-apagado">{bajada}</span>}
    </button>
  )
}
