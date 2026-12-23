import type { ReactNode } from 'react'

// Íconos del diseño del panel (docs/diseno/panel-barbero.md, sección 2), con sus trazos exactos. Para los que no
// están acá se usa lucide-react con ICON_PROPS.

export type IconoProps = {
  size?: number
  strokeWidth?: number
  className?: string
}

/** Base de todos: 20px, trazo 1.8, en el color del texto. Siempre decorativos: el nombre va en el botón o link. */
function Svg({ size = 20, strokeWidth = 1.8, className, children }: IconoProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {children}
    </svg>
  )
}

export function IconoMenu(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Svg>
  )
}

/** "Llegó sin turno" y, con size 28 y trazo 2 en dorado, el logo. */
export function IconoTijeras(props: IconoProps) {
  return (
    <Svg {...props}>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M8.5 8.5L20 20M8.5 15.5L20 4" />
    </Svg>
  )
}

export function IconoCampana(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M6 9a6 6 0 1112 0c0 6 3 7 3 7H3s3-1 3-7M10 20a2 2 0 004 0" />
    </Svg>
  )
}

export function IconoInicio(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z" />
    </Svg>
  )
}

export function IconoAgenda(props: IconoProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </Svg>
  )
}

export function IconoClientes(props: IconoProps) {
  return (
    <Svg {...props}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5" />
      <circle cx="17" cy="9" r="2.8" />
      <path d="M17 14.5c2.5 0 4 1.6 4.8 4.5" />
    </Svg>
  )
}

export function IconoEstadisticas(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M5 20V12M10 20V6M15 20v-9M20 20V9" />
    </Svg>
  )
}

export function IconoAjustes(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
      <circle cx="15" cy="6" r="2" />
      <circle cx="9" cy="12" r="2" />
      <circle cx="17" cy="18" r="2" />
    </Svg>
  )
}

export function IconoIngresos(props: IconoProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M14.6 9.3c-.4-1-1.4-1.6-2.6-1.6-1.5 0-2.6.8-2.6 2s1 1.7 2.7 2.1 2.7.9 2.7 2.2-1.2 2-2.7 2c-1.3 0-2.3-.6-2.7-1.7M12 6v1.6M12 16.4V18" />
    </Svg>
  )
}

export function IconoCortes(props: IconoProps) {
  return (
    <Svg {...props}>
      <circle cx="5.5" cy="5.5" r="2.3" />
      <circle cx="18.5" cy="5.5" r="2.3" />
      <circle cx="5.5" cy="18.5" r="2.3" />
      <circle cx="18.5" cy="18.5" r="2.3" />
      <path d="M7.2 7.2l9.6 9.6M16.8 7.2l-9.6 9.6" />
    </Svg>
  )
}

export function IconoTurnosPendientes(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M20 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v11a2 2 0 002 2h5M8 3v4M16 3v4M4 10h16" />
      <circle cx="17" cy="17" r="4" />
      <path d="M17 15v2l1.2 1" />
    </Svg>
  )
}

export function IconoNuevoTurno(props: IconoProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5" />
    </Svg>
  )
}

export function IconoReloj(props: IconoProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Svg>
  )
}

export function IconoMas(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  )
}

export function IconoMasCirculo(props: IconoProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </Svg>
  )
}

export function IconoChevronDerecha(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M9 6l6 6-6 6" />
    </Svg>
  )
}

export function IconoChevronIzquierda(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M15 18l-6-6 6-6" />
    </Svg>
  )
}

export function IconoChevronAbajo(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M6 9l6 6 6-6" />
    </Svg>
  )
}

export function IconoBuscar(props: IconoProps) {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </Svg>
  )
}

export function IconoEstrella(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z" />
    </Svg>
  )
}

export function IconoNuevoCliente(props: IconoProps) {
  return (
    <Svg {...props}>
      <circle cx="10" cy="8" r="3.5" />
      <path d="M3.5 20c.8-3.6 3.2-5.5 6.5-5.5 1.4 0 2.6.3 3.6.9M18 12v6M15 15h6" />
    </Svg>
  )
}

export function IconoEditar(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M4 20h4L19 9l-4-4L4 16z" />
    </Svg>
  )
}

export function IconoWhatsapp(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-3.7-.9z" />
    </Svg>
  )
}

export function IconoEliminar(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />
    </Svg>
  )
}

export function IconoGastos(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M5 7c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3zM5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" />
    </Svg>
  )
}

export function IconoEvolucion(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M4 18l5-6 4 3 7-9" />
    </Svg>
  )
}

export function IconoCheck(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Svg>
  )
}

export function IconoCheckCirculo(props: IconoProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l3 3 5-6" />
    </Svg>
  )
}

export function IconoCancelado(props: IconoProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9l6 6M15 9l-6 6" />
    </Svg>
  )
}

export function IconoDocumento(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5M9 13h6M9 17h6" />
    </Svg>
  )
}

export function IconoBillete(props: IconoProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
    </Svg>
  )
}

export function IconoEnlace(props: IconoProps) {
  return (
    <Svg {...props}>
      <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />
    </Svg>
  )
}
