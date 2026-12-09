import { useParams } from 'react-router'
import { NoEncontradoPage } from '../../routes/NoEncontradoPage'
import { Placeholder } from '../../routes/Placeholder'
import { esSlugReservado } from '../../routes/slugsReservados'

export function BarberiaPage() {
  const { slug = '' } = useParams()
  if (esSlugReservado(slug)) return <NoEncontradoPage />
  return <Placeholder titulo={`Barbería: ${slug}`} />
}
