import { Link, useLocation } from 'react-router'
import { rutaIngresar } from '../../auth/rutaDeVuelta'
import { useAuth } from '../../auth/useAuth'
import { Avatar, buttonClassName, cx } from '../../components/ui'
import { esSlugReservado } from '../../routes/slugsReservados'
import { IconoTijeras } from '../barbero/iconos'

/** Pantallas de acceso: ya se está ingresando, así que no va el botón "Ingresar". */
const RUTAS_DE_ACCESO = new Set([
  '/entrar',
  '/ingresar',
  '/registro',
  '/recuperar',
  '/restablecer',
  '/completar-perfil',
])

const foco = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto'
const claseLink = cx('rounded-sm py-2 text-sm font-semibold whitespace-nowrap lg:text-[15px]', foco)

/** La página de una barbería (/:slug) o su reserva (/:slug/reservar). */
function esDeUnaBarberia(ruta: string) {
  const slug = /^\/([^/]+)(\/reservar)?$/.exec(ruta)?.[1]
  return slug !== undefined && !esSlugReservado(slug)
}

/**
 * Encabezado de todas las pantallas que no son del panel (lo pone RaizLayout): el logo, que lleva al inicio de cada
 * uno, y los links según la sesión. Misma columna que las pantallas: 480px y, desde lg, 1040px.
 */
export function EncabezadoCliente() {
  const { usuario, rol, cargando } = useAuth()
  const { pathname, search } = useLocation()
  const ruta = pathname.replace(/\/+$/, '') || '/'
  const esDuenio = rol === 'DUENO'
  const inicio = esDuenio ? '/panel' : usuario ? '/mis-turnos' : '/'
  // Con el perfil incompleto, Mis turnos y Mi cuenta mandan de nuevo a /completar-perfil.
  const conCuenta = usuario !== null && ruta !== '/completar-perfil'

  return (
    <header
      className={cx(
        'mx-auto flex min-h-14 w-full max-w-[480px] items-center justify-between gap-3',
        'pt-[max(12px,env(safe-area-inset-top))] pr-[max(20px,env(safe-area-inset-right))] pl-[max(20px,env(safe-area-inset-left))]',
        'lg:max-w-[1088px] lg:pt-6 lg:pr-[max(24px,env(safe-area-inset-right))] lg:pl-[max(24px,env(safe-area-inset-left))]',
      )}
    >
      <Link
        to={inicio}
        aria-label="Barber YA, ir al inicio"
        className={cx(
          'flex min-h-11 items-center gap-2 rounded-xl font-titulo text-xl font-bold tracking-tight whitespace-nowrap lg:text-[22px]',
          foco,
        )}
      >
        <IconoTijeras size={24} strokeWidth={2} className="shrink-0 text-oro-texto lg:size-7" />
        {/* En pantallas muy angostas, con "Panel" sumado, queda solo la tijera. */}
        <span className={cx(esDuenio && 'max-[359px]:hidden')}>
          Barber <span className="text-oro-texto">YA</span>
        </span>
      </Link>

      {/* Mientras se recupera la sesión no se muestra nada, para que no aparezca "Ingresar" y se vaya. */}
      {!cargando && (
        <nav aria-label="Tu cuenta" className="flex items-center gap-3 min-[360px]:gap-4 lg:gap-5">
          {esDuenio && (
            <Link to="/panel" className={claseLink}>
              Panel
            </Link>
          )}
          {conCuenta && ruta !== '/mis-turnos' && (
            <Link to="/mis-turnos" className={claseLink}>
              Mis turnos
            </Link>
          )}
          {conCuenta && (
            <Link to="/mi-cuenta" aria-label="Mi cuenta" className={cx('rounded-full', foco)}>
              <Avatar
                name={[usuario.nombre, usuario.apellido].filter(Boolean).join(' ') || usuario.email}
                size="sm"
                tone="barbero"
                className="lg:size-11 lg:text-[15px]"
              />
            </Link>
          )}
          {!usuario && !RUTAS_DE_ACCESO.has(ruta) && (
            <Link
              // Desde una barbería vuelve a donde estaba, con el servicio, el día y la hora elegidos.
              to={esDeUnaBarberia(ruta) ? rutaIngresar(pathname + search) : '/entrar'}
              className={buttonClassName('secondary', false, 'min-h-11! px-4! text-sm!')}
            >
              Ingresar
            </Link>
          )}
        </nav>
      )}
    </header>
  )
}
