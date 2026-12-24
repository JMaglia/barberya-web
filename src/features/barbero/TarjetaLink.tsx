import { Copy, Link2, Share2 } from 'lucide-react'
import { Button, buttonClassName, Card, ICON_PROPS, Label, useToast } from '../../components/ui'
import { linkReservas, MENSAJE_NO_SE_COPIO } from './linkReservas'

type TarjetaLinkProps = {
  slug: string
  /** Muestra "Compartir en Instagram o WhatsApp". Con este nombre se arma el texto del mensaje. */
  compartirComo?: string
}

/** Link público de la barbería (`origin/slug`) con "Copiar" y, opcional, "Compartir". */
export function TarjetaLink({ slug, compartirComo }: TarjetaLinkProps) {
  const { toast } = useToast()
  const { link, linkVisible, mensaje, puedeCompartirNativo, copiar, compartir } = linkReservas(
    slug,
    compartirComo,
  )

  async function alCopiar() {
    if (await copiar()) toast({ tipo: 'exito', mensaje: 'Link copiado' })
    else toast({ tipo: 'error', mensaje: MENSAJE_NO_SE_COPIO })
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
          onClick={alCopiar}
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
