import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { authApi } from '../../../api/auth'
import { QUERY_KEY_ME } from '../../../auth/AuthContext'
import { Cargando } from '../../../auth/RequireAuth'
import { rutaDeVueltaSegura, rutaIngresar } from '../../../auth/rutaDeVuelta'
import { useAuth } from '../../../auth/useAuth'
import { AvisoError } from '../../../components/compartidos/AvisoError'
import { PantallaAcceso } from '../../../components/compartidos/PantallaAcceso'
import { Button, TextField } from '../../../components/ui'
import { aplicarErrorApi } from '../../../lib/errores'
import { perfilEsquema, type DatosPerfil } from './esquemas'

/**
 * /completar-perfil?volver=<ruta>: nombre y celular, que el backend exige para reservar (perfilCompleto). Se llega
 * después de ingresar o desde RequireCliente; al guardar sigue a `volver`.
 */
export function CompletarPerfilPage() {
  const { usuario, cargando } = useAuth()
  const [params] = useSearchParams()
  const volver = params.get('volver')
  const destino = rutaDeVueltaSegura(volver) ?? '/'
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [guardado, setGuardado] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DatosPerfil>({
    resolver: zodResolver(perfilEsquema),
    values: { nombre: usuario?.nombre ?? '', telefono: usuario?.telefono ?? '' },
    resetOptions: { keepDirtyValues: true },
  })

  async function guardar(datos: DatosPerfil) {
    try {
      const me = await authApi.actualizarPerfil(datos)
      setGuardado(true)
      // /me ya vuelve con perfilCompleto: se actualiza la sesión sin pedirlo de nuevo.
      queryClient.setQueryData(QUERY_KEY_ME, me)
      navigate(destino, { replace: true })
    } catch (e) {
      aplicarErrorApi(e, setError, ['nombre', 'telefono'])
    }
  }

  if (cargando) return <Cargando />
  // Sin sesión: primero ingresar (que después vuelve acá si hace falta).
  if (!usuario) return <Navigate to={rutaIngresar(volver)} replace />
  if (usuario.perfilCompleto && !guardado && !isSubmitting) return <Navigate to={destino} replace />

  return (
    <PantallaAcceso
      enCompu="tarjeta"
      titulo="Completá tus datos"
      bajada="Los necesita la barbería para confirmarte el turno."
    >
      <form onSubmit={handleSubmit(guardar)} noValidate className="flex flex-col gap-4">
        <TextField
          label="Nombre"
          autoComplete="name"
          placeholder="Tu nombre"
          error={errors.nombre?.message}
          {...register('nombre')}
        />
        <TextField
          label="Celular"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="11 5555 5555"
          hint="Con código de área."
          error={errors.telefono?.message}
          {...register('telefono')}
        />
        <AvisoError>{errors.root?.message}</AvisoError>
        <Button type="submit" fullWidth loading={isSubmitting}>
          Guardar y seguir
        </Button>
      </form>
    </PantallaAcceso>
  )
}
