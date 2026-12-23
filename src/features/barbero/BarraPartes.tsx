import { formatoPrecio } from '../../lib/formatoPrecio'

type Parte = { etiqueta: string; valor: number }

const COLORES = ['bg-crema', 'bg-barra-apagada']

/** Una barra partida en dos (ej. fijos vs. variables) con su referencia y montos debajo. */
export function BarraPartes({ titulo, partes }: { titulo: string; partes: [Parte, Parte] }) {
  const total = partes[0].valor + partes[1].valor
  const aria = `${titulo}: ${partes.map((p) => `${p.etiqueta} ${formatoPrecio(p.valor)}`).join(', ')}`
  return (
    <div className="flex flex-col gap-2">
      <div role="img" aria-label={aria} className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-neutro-bg">
        {total > 0 &&
          partes.map(
            (parte, i) =>
              parte.valor > 0 && (
                <span
                  key={parte.etiqueta}
                  title={`${parte.etiqueta}: ${formatoPrecio(parte.valor)}`}
                  className={`${COLORES[i]} h-full first:rounded-l-full last:rounded-r-full`}
                  style={{ width: `${(parte.valor / total) * 100}%` }}
                />
              ),
          )}
      </div>
      <ul aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 text-detalle">
        {partes.map((parte, i) => (
          <li key={parte.etiqueta} className="flex items-center gap-1.5">
            <span className={`size-2 rounded-full ${COLORES[i]}`} />
            {parte.etiqueta} · <span className="font-semibold text-texto">{formatoPrecio(parte.valor)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
