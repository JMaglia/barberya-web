import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { Button, Caption, Card, TextField } from '../../../components/ui'
import { CLASE_TARJETA_PRINCIPAL } from './estilos'
import { slugDesdeLink } from './misTurnos'

const esquema = z.object({
  link: z
    .string()
    .refine((v) => slugDesdeLink(v) !== null, 'Revisá el link: tiene que ser el de tu barbería en BarberYA'),
})

/** Cuenta sin ningún turno: pegar el link de la barbería (o solo su nombre en el link) para ir a reservar. */
export function BuscarBarberia() {
  const navigate = useNavigate()
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(esquema),
    defaultValues: { link: '' },
  })

  return (
    <div className="flex flex-col gap-5">
      <Card className={CLASE_TARJETA_PRINCIPAL}>
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) =>
            void handleSubmit(({ link }) => {
              const slug = slugDesdeLink(link)
              if (slug) void navigate(`/${slug}`)
            })(e)
          }
        >
          <TextField
            label="¿Cuál es el link de tu barbería?"
            placeholder={`${window.location.host}/tu-barberia`}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            inputMode="url"
            error={formState.errors.link?.message}
            {...register('link')}
          />
          <Button type="submit" fullWidth>
            Ir a la barbería
          </Button>
        </form>
      </Card>
      <Card>
        <h2 className="font-sans text-[15px] font-semibold tracking-normal">¿No tenés el link?</h2>
        <Caption className="mt-1">Pedíselo a tu barbero. Suele estar en la bio de su Instagram.</Caption>
      </Card>
      <Caption>Cuando reserves, tus turnos y tu barbería van a aparecer acá.</Caption>
    </div>
  )
}
