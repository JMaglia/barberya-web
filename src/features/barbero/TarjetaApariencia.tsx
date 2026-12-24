import { SunMoon } from 'lucide-react'
import { useState } from 'react'
import { Card, ICON_PROPS, Label, SelectableChip } from '../../components/ui'
import { guardarTema, leerTema, type Tema } from '../../lib/tema'

const OPCIONES: { tema: Tema; texto: string }[] = [
  { tema: 'oscuro', texto: 'Oscuro' },
  { tema: 'claro', texto: 'Claro' },
  { tema: 'sistema', texto: 'Como el celular' },
]

/** Tema de la app en este dispositivo. */
export function TarjetaApariencia() {
  const [elegido, setElegido] = useState(leerTema)

  function elegir(tema: Tema) {
    guardarTema(tema)
    setElegido(tema)
  }

  return (
    <Card className="flex flex-col gap-3">
      <Label as="h2" className="flex items-center gap-2">
        <SunMoon {...ICON_PROPS} size={18} aria-hidden />
        Apariencia
      </Label>
      <div role="group" aria-label="Tema" className="flex flex-wrap gap-2">
        {OPCIONES.map(({ tema, texto }) => (
          <SelectableChip key={tema} selected={tema === elegido} onClick={() => elegir(tema)}>
            {texto}
          </SelectableChip>
        ))}
      </div>
    </Card>
  )
}
