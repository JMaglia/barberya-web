import { useState } from 'react'
import { estaPospuesto, posponer, useAgregarAInicio } from '../../lib/agregarAInicio'
import { Button, Modal } from '../ui'
import { GuiaInicioModal } from './GuiaInicioModal'

type PopupAgregarAInicioProps = {
  titulo: string
  /** Ver `GuiaInicioModal`. */
  ruta: string
}

/**
 * Invita a agregar BarberYA a la pantalla de inicio. Solo en el celular y si no está abierta desde el ícono. Cualquier
 * respuesta (también cerrarlo) lo oculta 30 días: en iPhone no se puede saber si la agregó.
 */
export function PopupAgregarAInicio({ titulo, ruta }: PopupAgregarAInicioProps) {
  const { caso, esCelular, agregar } = useAgregarAInicio()
  const [abierto, setAbierto] = useState<'popup' | 'guia' | null>(() => (estaPospuesto() ? null : 'popup'))

  if (!esCelular || caso === 'agregada') return null

  function ahoraNo() {
    posponer()
    setAbierto(null)
  }

  async function alAgregar() {
    posponer()
    if (caso !== 'prompt') {
      setAbierto('guia')
      return
    }
    setAbierto(null)
    if (!(await agregar())) setAbierto('guia')
  }

  return (
    <>
      <Modal
        open={abierto === 'popup'}
        onClose={ahoraNo}
        title={titulo}
        footer={
          <>
            <Button fullWidth onClick={() => void alAgregar()}>
              Agregar
            </Button>
            <Button variant="ghost" fullWidth onClick={ahoraNo}>
              Ahora no
            </Button>
          </>
        }
      >
        <p>
          Agregá BarberYA a tu pantalla de inicio y entrá con un toque. No tenés que descargar nada de una
          tienda.
        </p>
      </Modal>
      <GuiaInicioModal open={abierto === 'guia'} onClose={() => setAbierto(null)} ruta={ruta} />
    </>
  )
}
