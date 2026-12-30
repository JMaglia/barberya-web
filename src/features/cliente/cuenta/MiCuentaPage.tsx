import { LogOut, Pencil, Smartphone } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../../auth/useAuth'
import { GuiaInicioModal } from '../../../components/compartidos/GuiaInicioModal'
import { AppHeader, AppShell, Avatar, Button, Card, ICON_PROPS, Label } from '../../../components/ui'
import { useAgregarAInicio } from '../../../lib/agregarAInicio'
import { CLASE_TARJETA_COMPU } from '../../../lib/estilos'
import { CLASE_AVISO } from '../turnos/estilos'
import { EditarDatosModal } from './EditarDatosModal'

/** /mi-cuenta (diseño C8): datos del cliente, editarlos y cerrar sesión. */
export function MiCuentaPage() {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()
  const [editando, setEditando] = useState(false)
  const [saliendo, setSaliendo] = useState(false)
  const { caso } = useAgregarAInicio()
  const [guiaAbierta, setGuiaAbierta] = useState(false)

  // RequireCliente ya garantiza la sesión; esto es solo para el tipo.
  if (!usuario) return null
  const nombreCompleto = [usuario.nombre, usuario.apellido].filter(Boolean).join(' ')

  async function cerrarSesion() {
    setSaliendo(true)
    // Primero salir de la ruta protegida: si no, al cerrarse la sesión RequireCliente manda a /ingresar.
    await navigate('/', { replace: true })
    await logout()
  }

  return (
    <AppShell variant="page">
      <div className={CLASE_TARJETA_COMPU}>
        <AppHeader title="Mi cuenta" backTo="/mis-turnos" />
        <div className="flex flex-col gap-6 lg:mt-3">
          <div className="flex items-center gap-4">
            <Avatar name={nombreCompleto || usuario.email} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-lg font-bold">{nombreCompleto || 'Sin nombre'}</p>
              <p className="truncate text-detalle">{usuario.email}</p>
            </div>
          </div>

          <section aria-labelledby="titulo-datos" className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Label as="h2">
                <span id="titulo-datos">Mis datos</span>
              </Label>
              <Button
                variant="ghost"
                iconLeft={<Pencil {...ICON_PROPS} aria-hidden />}
                onClick={() => setEditando(true)}
              >
                Editar
              </Button>
            </div>
            <Card className="flex flex-col gap-4">
              <Dato titulo="Nombre">{nombreCompleto || '—'}</Dato>
              <Dato titulo="Celular">{usuario.telefono ?? '—'}</Dato>
              <Dato titulo="Mail">{usuario.email}</Dato>
            </Card>
          </section>

          {caso !== 'agregada' && (
            <Button
              variant="secondary"
              fullWidth
              iconLeft={<Smartphone {...ICON_PROPS} aria-hidden />}
              onClick={() => setGuiaAbierta(true)}
            >
              Agregar a inicio
            </Button>
          )}
          <Button
            variant="ghost"
            fullWidth
            className={CLASE_AVISO}
            loading={saliendo}
            iconLeft={<LogOut {...ICON_PROPS} aria-hidden />}
            onClick={() => void cerrarSesion()}
          >
            Cerrar sesión
          </Button>
        </div>
      </div>

      <GuiaInicioModal open={guiaAbierta} onClose={() => setGuiaAbierta(false)} ruta="/mis-turnos" />
      <EditarDatosModal open={editando} usuario={usuario} onClose={() => setEditando(false)} />
    </AppShell>
  )
}

function Dato({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div>
      <Label>{titulo}</Label>
      <p className="mt-1 font-medium">{children}</p>
    </div>
  )
}
