export function parseQuantity(input: string): number | null {
  const text = input.trim()
  if (!/^\d+$/.test(text)) return null
  const value = Number(text)
  return Number.isSafeInteger(value) ? value : null
}
/** Комментарий обязателен только для «Другое». */
export function cleanComment(reason: string, comment = ''): string | undefined | null {
  if (reason !== 'Другое') return undefined
  return comment.trim() || null
}
