/**
 * Link de WhatsApp (wa.me) con el mensaje. El número va con código de país y sin símbolos: si ya trae "+" o empieza
 * con 54 se deja; si no, se toma como celular argentino (se saca el 0 de larga distancia y va 549 adelante).
 * null si no hay celular o es muy corto.
 */
export function linkWhatsApp(telefono: string | null, mensaje: string): string | null {
  if (!telefono) return null
  let digitos = telefono.replace(/\D/g, '')
  if (digitos.startsWith('00')) digitos = digitos.slice(2)
  else if (!telefono.trim().startsWith('+') && !digitos.startsWith('54')) {
    digitos = digitos.replace(/^0+/, '')
    if (digitos.length < 8) return null
    digitos = `549${digitos}`
  }
  if (digitos.length < 8) return null
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensaje)}`
}
