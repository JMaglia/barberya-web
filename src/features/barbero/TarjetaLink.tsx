import { Copy, Link2, Share2 } from 'lucide-react'
import { Button, buttonClassName, Card, ICON_PROPS, Label, useToast } from '../../components/ui'

type TarjetaLinkProps = {
  slug: string
  /** Muestra "Compartir en Instagram o WhatsApp". Con este nombre se arma el texto del mensaje. */
  compartirComo?: string
}

/** Link público de la barbería (`origin/slug`) con "Copiar" y, opcional, "Compartir". */
export function TarjetaLink({ slug, compartirComo }: TarjetaLinkProps) {
  const { toast } = useToast()
  const link = `${window.location.origin}/${slug}`
  const linkVisible = `${window.location.host}/${slug}`
  const mensaje = compartirComo ? `Reservá tu turno en ${compartirComo}: ${link}` : link
  const puedeCompartirNativo = typeof navigator.share === 'function'

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link)
      toast({ tipo: 'exito', mensaje: 'Link copiado' })
    } catch {
      toast({ tipo: 'error', mensaje: 'No pudimos copiarlo. Mantené apretado el link para copiarlo a mano.' })
    }
  }

  async function compartir() {
    try {
      await navigator.share({ title: compartirComo, text: mensaje, url: link })
    } catch {
      // Cerró el menú de compartir (AbortError) o el navegador no pudo: no hay nada que avisar.
    }
  }

  const iconoCompartir = <Share2 {...ICON_PROPS} size={18} aria-hidden />

  return (
    <Card className="flex flex-col gap-3">
      <Label as="h2" className="flex items-center gap-2">
        <Link2 {...ICON_PROPS} size={18} aria-hidden />
        {compartirComo ? 'Link para que te reserven' : 'Tu link'}
      </Label>
      <div className="flex min-h-12 items-center gap-2 rounded-full border border-borde bg-neutro-bg py-1 pr-1 pl-4">
        <span className="min-w-0 flex-1 truncate text-[15px]" title={link}>
          {linkVisible}
        </span>
        <Button
          variant="secondary"
          onClick={copiar}
          iconLeft={<Copy {...ICON_PROPS} size={16} aria-hidden />}
        >
          Copiar
        </Button>
      </div>
      {compartirComo &&
        (puedeCompartirNativo ? (
          <Button variant="secondary" fullWidth onClick={compartir} iconLeft={iconoCompartir}>
            Compartir en Instagram o WhatsApp
          </Button>
        ) : (
          // Sin Web Share (ej. escritorio): WhatsApp Web con el mensaje armado.
          <a
            href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClassName('secondary', true)}
          >
            {iconoCompartir}
            Compartir en WhatsApp
          </a>
        ))}
    </Card>
  )
}
