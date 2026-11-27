import type { Ajustes } from './types'

export function formatearPrecio(precio: number | null, a: Ajustes): string {
  if (precio === null || Number.isNaN(precio)) return 'Sin precio'
  const conDecimales = a.decimales === '2' || (a.decimales === 'auto' && !Number.isInteger(precio))
  const locale = a.miles === 'punto' ? 'es-CO' : 'en-US'
  const texto = new Intl.NumberFormat(locale, {
    minimumFractionDigits: conDecimales ? 2 : 0,
    maximumFractionDigits: conDecimales ? 2 : 0,
    useGrouping: 'always',
  }).format(precio)
  return a.moneda ? `${a.moneda} ${texto}` : texto
}

export function formatearCantidad(n: number): string {
  return new Intl.NumberFormat('es-CO', { useGrouping: 'always' }).format(n)
}

/**
 * Convierte un texto de precio a número aceptando los formatos más comunes:
 * "1.500", "1,500", "$ 1.234,50", "1,234.50", "12.5", "12,5".
 */
export function parsearPrecio(valor: unknown): number | null {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null
  if (valor === null || valor === undefined) return null
  let s = String(valor).trim().replace(/[^\d.,-]/g, '')
  if (!s || !/\d/.test(s)) return null

  const ultimoPunto = s.lastIndexOf('.')
  const ultimaComa = s.lastIndexOf(',')
  if (ultimoPunto >= 0 && ultimaComa >= 0) {
    // el que aparece último es el separador decimal
    const dec = ultimoPunto > ultimaComa ? '.' : ','
    const miles = dec === '.' ? ',' : '.'
    s = s.split(miles).join('').replace(dec, '.')
  } else if (ultimoPunto >= 0 || ultimaComa >= 0) {
    const sep = ultimoPunto >= 0 ? '.' : ','
    const partes = s.split(sep)
    const ultima = partes[partes.length - 1]
    // "1.500" o "1.500.000" → miles; "12.5" o "12,50" → decimal
    if (partes.length > 2 || ultima.length === 3) s = partes.join('')
    else s = partes.join('.')
  }
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

/* ------------------------- Tasas BCV (Bs y €) ------------------------- */

/** Monto con 2 decimales siempre (Bs y € se manejan así). */
export function formatearMonto(n: number, simbolo: string, a: Ajustes): string {
  const locale = a.miles === 'punto' ? 'es-CO' : 'en-US'
  const texto = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: 'always',
  }).format(n)
  return `${simbolo} ${texto}`
}

/** Tasa tal como se escribió (hasta 4 decimales, mínimo 2): 245,671 → "245,671". */
export function formatearTasa(n: number, a: Ajustes): string {
  const locale = a.miles === 'punto' ? 'es-CO' : 'en-US'
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 4, useGrouping: 'always' }).format(n)
}

/** La tasa elegida en Ajustes para calcular bolívares (null si no está cargada). */
export function tasaElegida(a: Ajustes): number | null {
  return a.tasaUsar === 'EUR' ? a.tasaEUR : a.tasaUSD
}

export function nombreTasa(a: Ajustes): string {
  return a.tasaUsar === 'EUR' ? 'Euro BCV' : 'Dólar BCV'
}

/**
 * Precio → bolívares. El precio del Excel se multiplica 1 a 1 por la tasa elegida
 * (BCV $ o BCV €), como se acostumbra a cobrar en la tienda.
 */
export function enBolivares(precio: number | null, a: Ajustes): number | null {
  const tasa = tasaElegida(a)
  if (precio === null || !tasa) return null
  return precio * tasa
}

/**
 * Lee una tasa escrita a mano. A diferencia de los precios, un único separador
 * siempre es decimal: "245,671" → 245.671 (el BCV publica tasas con varios decimales).
 */
export function parsearTasa(texto: string): number | null {
  let s = texto.trim().replace(/[^\d.,]/g, '')
  if (!s || !/\d/.test(s)) return null
  const punto = s.lastIndexOf('.')
  const coma = s.lastIndexOf(',')
  if (punto >= 0 && coma >= 0) {
    const dec = punto > coma ? '.' : ','
    s = s.split(dec === '.' ? ',' : '.').join('').replace(dec, '.')
  } else {
    const sep = punto >= 0 ? '.' : ','
    const partes = s.split(sep)
    s = partes.length > 2 ? partes.join('') : partes.join('.')
  }
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? n : null
}

/** Días completos desde la fecha dada hasta hoy (según el calendario local). */
export function diasDesde(fechaISO: string): number {
  const f = new Date(fechaISO)
  const hoy = new Date()
  const a = Date.UTC(f.getFullYear(), f.getMonth(), f.getDate())
  const b = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  return Math.round((b - a) / 86_400_000)
}

export function describirFecha(fechaISO: string): string {
  const d = diasDesde(fechaISO)
  if (d <= 0) return 'hoy'
  if (d === 1) return 'ayer'
  return new Date(fechaISO).toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
