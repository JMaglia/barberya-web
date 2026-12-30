import { Copy } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import { Button, Card, ICON_PROPS, Label, Modal } from '../../components/ui'
import { FilaDiaCompu, COLUMNAS_SEMANA } from './FilaDiaCompu'
import { DIAS_SEMANA, type SemanaFormulario } from './horarios'
import {
  diasParaCopiarLunes,
  franjasDelLunes,
  MARCAS,
  posicionHora,
  resumenSemana,
  textoHoras,
} from './horariosCompu'

type SemanaCompuProps = {
  formulario: UseFormReturn<SemanaFormulario>
  /** "Guardar cambios", con el estado del guardado. */
  botonGuardar: ReactNode
  /** Error general del guardado. */
  aviso: ReactNode
}

/** La semana de Mis horarios en compu: una fila por día, "Copiar lunes" y el resumen. El formulario es el de siempre. */
export function SemanaCompu({ formulario, botonGuardar, aviso }: SemanaCompuProps) {
  const [confirmando, setConfirmando] = useState(false)
  const dias = useWatch({ control: formulario.control, name: 'dias' })
  const semana = { dias }
  const aCopiar = diasParaCopiarLunes(semana)
  const { diasAbiertos, minutos, desde, hasta } = resumenSemana(semana)

  /** Cambia el formulario; se guarda recién con "Guardar cambios". */
  function copiarLunes() {
    for (const i of aCopiar) {
      formulario.clearErrors(`dias.${i}`)
      formulario.setValue(`dias.${i}.franjas`, franjasDelLunes(semana), { shouldDirty: true })
    }
    setConfirmando(false)
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="secondary"
          iconLeft={<Copy {...ICON_PROPS} size={18} aria-hidden />}
          disabled={aCopiar.length === 0}
          onClick={() => setConfirmando(true)}
        >
          Copiar lunes a toda la semana
        </Button>
        {botonGuardar}
      </div>
      {aviso}

      <Card padding="none">
        <div aria-hidden className={`${COLUMNAS_SEMANA} pt-4 pb-1`}>
          <div className="relative col-start-2 h-4">
            {MARCAS.map((hora) => (
              <span
                key={hora}
                className="absolute -translate-x-1/2 text-[11px] text-apagado"
                style={{ left: `${posicionHora(hora)}%` }}
              >
                {hora}
              </span>
            ))}
          </div>
        </div>
        <ul className="divide-y divide-borde">
          {DIAS_SEMANA.map((dia, indice) => (
            <FilaDiaCompu key={dia.diaSemana} indice={indice} nombre={dia.nombre} formulario={formulario} />
          ))}
        </ul>
      </Card>

      <dl aria-label="Resumen de la semana" className="grid grid-cols-3 gap-4">
        <Dato etiqueta="Días abiertos">{diasAbiertos}</Dato>
        <Dato etiqueta="Horas por semana">{textoHoras(minutos)}</Dato>
        <Dato etiqueta="Más temprano y más tarde">{desde && hasta ? `${desde} a ${hasta}` : '—'}</Dato>
      </dl>

      <Modal
        open={confirmando}
        onClose={() => setConfirmando(false)}
        title="¿Copiar el lunes a toda la semana?"
        footer={
          <>
            <Button fullWidth onClick={copiarLunes}>
              Sí, copiar
            </Button>
            <Button variant="ghost" fullWidth onClick={() => setConfirmando(false)}>
              Cancelar
            </Button>
          </>
        }
      >
        <p>
          Los horarios del lunes reemplazan los de los demás días abiertos. Los días cerrados siguen cerrados.
          Para que quede, después tocá «Guardar cambios».
        </p>
      </Modal>
    </>
  )
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-tarjeta border border-borde bg-superficie p-4">
      <dt>
        <Label>{etiqueta}</Label>
      </dt>
      <dd className="font-titulo text-[22px] font-bold">{children}</dd>
    </div>
  )
}
