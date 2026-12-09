import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Modal } from './Modal'
import { describe, expect, it, vi } from 'vitest'

function ConModal({ onClose }: { onClose?: () => void }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <button onClick={() => setAbierto(true)}>Abrir</button>
      <Modal
        open={abierto}
        onClose={() => {
          onClose?.()
          setAbierto(false)
        }}
        title="¿Cancelar el turno?"
      >
        <button>Adentro</button>
      </Modal>
    </>
  )
}

describe('Modal', () => {
  it('abre con título accesible y Escape lo cierra', async () => {
    const onClose = vi.fn()
    render(<ConModal onClose={onClose} />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))

    const dialogo = screen.getByRole('dialog', { name: '¿Cancelar el turno?' })
    expect(dialogo).toHaveAttribute('open')
    expect(document.documentElement.style.overflow).toBe('hidden')

    screen.getByRole('button', { name: 'Adentro' }).focus()
    await userEvent.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.documentElement.style.overflow).toBe('')
  })

  it('el click adentro no lo cierra, la X sí', async () => {
    render(<ConModal />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    await userEvent.click(screen.getByText('¿Cancelar el turno?'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
