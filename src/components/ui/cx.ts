/** Une clases de Tailwind ignorando las vacías: cx('a', cond && 'b'). */
export function cx(...clases: Array<string | false | null | undefined>): string {
  return clases.filter(Boolean).join(' ')
}
