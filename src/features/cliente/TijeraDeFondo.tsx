import { cx } from '../../components/ui'
import { IconoTijeras } from '../barbero/iconos'

/**
 * Tijera grande y tenue, detrás de todo. En el celular solo se ve en Mis turnos (`enCelular`); desde lg, en todas las
 * pantallas del cliente. RaizLayout la recorta y la aísla (`isolate overflow-x-clip`): no genera scroll horizontal.
 */
export function TijeraDeFondo({ enCelular }: { enCelular: boolean }) {
  return (
    <div
      aria-hidden
      className={cx(
        'pointer-events-none absolute inset-x-0 top-0 -z-10 mx-auto max-w-[480px] lg:block lg:max-w-[1040px]',
        !enCelular && 'hidden',
      )}
    >
      <IconoTijeras
        size={190}
        strokeWidth={0.8}
        className="absolute top-14 -right-12 -rotate-24 text-oro opacity-10 min-[520px]:right-0 lg:top-16 lg:-right-16 lg:size-[300px] lg:opacity-6"
      />
    </div>
  )
}
