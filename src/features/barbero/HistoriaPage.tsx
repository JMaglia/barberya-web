import { useQuery } from '@tanstack/react-query'
import { Share2 } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'
import type { BarberiaResponse } from '../../api/types'
import { Button, Caption, EmptyState, ICON_PROPS, Spinner, useToast } from '../../components/ui'
import { partesDeFecha, textoFecha } from '../../lib/textoFechas'
import { useDisponibilidad, useServiciosPublicos } from '../cliente/consultas'
import { horaEnZona, hoyEnZona, zonaDe } from '../cliente/reserva/fechas'
import { useAhora } from '../cliente/turnos/useAhora'
import { compartirODescargar, puedeCompartirArchivo } from './compartirHistoria'
import { useBarberia } from './consultas'
import { generarHistoria, type DatosHistoria } from './dibujarHistoria'
import { ErrorDeCargaConEspera } from './ErrorDeCargaConEspera'
import { nombreArchivo, servicioMasCorto, turnosSinPisarse } from './historia'
import { linkReservas } from './linkReservas'
import { PantallaPanel } from './PantallaPanel'

/** Arma una historia de Instagram con los turnos libres de hoy, para compartirla con un toque. */
export function HistoriaPage() {
  const barberia = useBarberia()
  return (
    <PantallaPanel titulo="Subir historia con turnos" volverA="/panel">
      {barberia.isPending ? (
        <Cargando texto="Buscando tus turnos libres" />
      ) : barberia.isError ? (
        <ErrorDeCargaConEspera error={barberia.error} onReintentar={() => void barberia.refetch()} />
      ) : (
        <TurnosDeHoy barberia={barberia.data} />
      )}
    </PantallaPanel>
  )
}

const Cargando = ({ texto }: { texto: string }) => (
  <div className="flex justify-center py-16">
    <Spinner label={texto} />
  </div>
)

/** Los mismos turnos libres que ve el cliente al reservar, con el servicio más corto. */
function TurnosDeHoy({ barberia }: { barberia: BarberiaResponse }) {
  const ahora = useAhora()
  const zona = zonaDe(barberia)
  const hoy = hoyEnZona(zona, new Date(ahora))
  const servicios = useServiciosPublicos(barberia.slug)
  const servicio = servicioMasCorto(servicios.data ?? [])
  const disponibilidad = useDisponibilidad(barberia.slug, servicio?.id ?? null, hoy, hoy)

  const fallida = [servicios, disponibilidad].find((consulta) => consulta.isError)
  if (fallida)
    return <ErrorDeCargaConEspera error={fallida.error} onReintentar={() => void fallida.refetch()} />
  // Sin servicios activos, la disponibilidad no se pide.
  if (servicios.isPending || (servicio && disponibilidad.isPending))
    return <Cargando texto="Buscando tus turnos libres" />

  const libres = disponibilidad.data?.dias.find((dia) => dia.fecha === hoy)?.horarios ?? []
  const minutosPorTurno = (servicio?.duracionMin ?? 0) + barberia.pausaEntreTurnosMin
  const horas = turnosSinPisarse(libres, minutosPorTurno, ahora).map((turno) => horaEnZona(turno, zona))
  if (horas.length === 0) return <EmptyState title="No te quedan turnos libres hoy 🙌" />

  return <Historia slug={barberia.slug} nombre={barberia.nombre} hoy={hoy} horas={horas} />
}

type HistoriaProps = { slug: string; nombre: string; hoy: string; horas: string[] }

function Historia({ slug, nombre, hoy, horas }: HistoriaProps) {
  const { linkVisible, copiar } = linkReservas(slug)
  const { toast } = useToast()
  const datos: DatosHistoria = {
    fecha: textoFecha(partesDeFecha(hoy)),
    barberia: nombre,
    horas,
    link: linkVisible,
  }
  // La imagen se prepara antes de tocar el botón: Safari solo deja compartir enseguida del toque.
  const imagen = useQuery({
    queryKey: ['historia', datos],
    queryFn: () => generarHistoria(datos),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  })
  const archivo = useMemo(
    () => imagen.data && new File([imagen.data], nombreArchivo(hoy), { type: 'image/png' }),
    [imagen.data, hoy],
  )

  if (imagen.isError)
    return <ErrorDeCargaConEspera error={imagen.error} onReintentar={() => void imagen.refetch()} />
  if (!archivo) return <Cargando texto="Armando tu historia" />

  async function compartir(archivo: File) {
    // El link va primero: con el menú de compartir abierto, el navegador ya no deja copiar.
    if (await copiar()) {
      toast({
        tipo: 'exito',
        mensaje: 'Te copiamos tu link: pegalo en el sticker de Enlace de Instagram',
      })
    } else {
      toast({ tipo: 'error', mensaje: `No pudimos copiar tu link. Escribilo en el sticker: ${linkVisible}` })
    }
    await compartirODescargar(archivo)
  }

  return (
    <div className="flex flex-col items-center gap-5 lg:flex-row lg:items-start lg:gap-10">
      <VistaPrevia
        archivo={archivo}
        descripcion={`Tu historia, con turnos libres a las ${horas.join(', ')}`}
      />
      <div className="flex w-full flex-col gap-4 lg:flex-1 lg:pt-2">
        <Button
          fullWidth
          onClick={() => void compartir(archivo)}
          iconLeft={<Share2 {...ICON_PROPS} size={18} aria-hidden />}
        >
          Compartir en Instagram
        </Button>
        <Caption className="text-center lg:text-left">
          {puedeCompartirArchivo(archivo)
            ? 'Elegí Instagram y después Historia. Agregá el sticker de Enlace en el recuadro y pegá tu link: ya queda copiado.'
            : 'Descargamos la imagen y copiamos tu link. Subila a tu historia y pegá el link en el sticker de Enlace, en el recuadro.'}
        </Caption>
      </div>
    </div>
  )
}

function VistaPrevia({ archivo, descripcion }: { archivo: File; descripcion: string }) {
  const ref = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const url = URL.createObjectURL(archivo)
    if (ref.current) ref.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [archivo])

  return (
    <img
      ref={ref}
      alt={descripcion}
      width={1080}
      height={1920}
      className="h-auto w-full max-w-[250px] shrink-0 rounded-tarjeta border border-borde lg:max-w-[300px]"
    />
  )
}
