import type { ActualizarProveedorRequest, CrearProveedorRequest, ProveedorResponse } from '../../api/types'
import type { ProveedorFormulario } from './esquemas'

// Lógica de los proveedores, sin React.

export const RUTA_PROVEEDORES = '/panel/configuracion/proveedores'
export const rutaHistorialProveedor = (id: number) => `${RUTA_PROVEEDORES}/${id}`

const OPCIONALES = ['rubro', 'telefono', 'email', 'notas'] as const

/** Valores del formulario para un proveedor guardado (null → ""). */
export function valoresProveedor(proveedor: ProveedorResponse | null): ProveedorFormulario {
  return {
    nombre: proveedor?.nombre ?? '',
    rubro: proveedor?.rubro ?? '',
    telefono: proveedor?.telefono ?? '',
    email: proveedor?.email ?? '',
    notas: proveedor?.notas ?? '',
  }
}

/** POST del alta: sin los opcionales vacíos. */
export function pedidoAltaProveedor(datos: ProveedorFormulario): CrearProveedorRequest {
  const pedido: CrearProveedorRequest = { nombre: datos.nombre }
  for (const campo of OPCIONALES) {
    if (datos[campo] !== '') pedido[campo] = datos[campo]
  }
  return pedido
}

/**
 * Lo que cambió respecto del proveedor guardado (el PATCH es parcial). Un opcional vaciado va como "" (el backend
 * lo borra). El mail se compara sin mayúsculas: el backend lo guarda en minúsculas.
 */
export function cambiosProveedor(
  datos: ProveedorFormulario,
  proveedor: ProveedorResponse,
): ActualizarProveedorRequest {
  const pedido: ActualizarProveedorRequest = {}
  if (datos.nombre !== proveedor.nombre) pedido.nombre = datos.nombre
  for (const campo of OPCIONALES) {
    const guardado = proveedor[campo] ?? ''
    const igual =
      campo === 'email' ? datos.email.toLowerCase() === guardado.toLowerCase() : datos[campo] === guardado
    if (!igual) pedido[campo] = datos[campo]
  }
  return pedido
}
