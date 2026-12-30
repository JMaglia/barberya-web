import {
  Droplet,
  House,
  Package,
  ShoppingBag,
  SprayCan,
  Tag,
  Users,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react'

// Categorías de los gastos en compu: el ícono de cada una y la de los fijos, que la API todavía no guarda.

/** Lo que se muestra si el gasto no tiene categoría. */
export const CATEGORIA_OTRO = 'Otro'

/** Sin mayúsculas ni tildes: "Máquinas " → "maquinas". */
const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()

/** Por nombre normalizado. Las categorías de los variables las edita cada barbería: las demás llevan el de "Otro". */
const ICONOS: Partial<Record<string, LucideIcon>> = {
  insumos: Package,
  herramientas: Wrench,
  'productos para vender': ShoppingBag,
  limpieza: SprayCan,
  alquiler: House,
  luz: Zap,
  agua: Droplet,
  internet: Wifi,
  sueldos: Users,
}

export const iconoCategoria = (nombre: string): LucideIcon => ICONOS[normalizar(nombre)] ?? Tag

/** Categorías de los fijos, en el orden de los chips de Nuevo gasto fijo, con las palabras que las identifican. */
const CATEGORIAS_FIJO: { nombre: string; palabras: RegExp }[] = [
  { nombre: 'Alquiler', palabras: /\balquiler(es)?\b/ },
  { nombre: 'Luz', palabras: /\b(luz|electricidad)\b/ },
  { nombre: 'Agua', palabras: /\bagua\b/ },
  { nombre: 'Internet', palabras: /\b(internet|wifi|wi-fi)\b/ },
  { nombre: 'Sueldos', palabras: /\bsueldos?\b/ },
]

export const NOMBRES_CATEGORIA_FIJO = [...CATEGORIAS_FIJO.map(({ nombre }) => nombre), CATEGORIA_OTRO]

/**
 * Categoría de un gasto fijo según su concepto ("Luz del local" → "Luz"). El backend no guarda la categoría de los
 * fijos: cuando la mande, usar esa.
 */
export function categoriaDeFijo(concepto: string) {
  const texto = normalizar(concepto)
  return CATEGORIAS_FIJO.find(({ palabras }) => palabras.test(texto))?.nombre ?? CATEGORIA_OTRO
}
