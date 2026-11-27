/**
 * Normalización de texto para búsqueda.
 * - minúsculas, sin tildes (á→a, ñ→n)
 * - conserva "/" y "." dentro de medidas (1/2, 2.5) porque en ferretería importan
 * - todo lo demás se vuelve espacio
 */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9/.]+/g, ' ')
    // puntos o barras sueltos que no están entre dígitos no aportan
    .replace(/(^|\s)[/.]+|[/.]+(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Reduce plurales simples del español para que "tornillos" encuentre "tornillo"
 * y "llaves" encuentre "llave". Como la búsqueda es por "contiene", recortar de más
 * no hace daño ("cables" → "cabl" sigue encontrando "cable").
 */
export function stem(token: string): string {
  if (/\d/.test(token)) return token
  if (token.length > 4 && token.endsWith('es')) return token.slice(0, -2)
  if (token.length > 3 && token.endsWith('s')) return token.slice(0, -1)
  return token
}

export function tokenize(query: string): string[] {
  const n = normalize(query)
  if (!n) return []
  // sin duplicados, y los más largos primero (descartan más rápido)
  return [...new Set(n.split(' ').map(stem))].sort((a, b) => b.length - a.length)
}
