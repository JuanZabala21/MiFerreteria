import { normalize, tokenize } from './normalize'
import type { Producto } from './types'

/**
 * Índice en memoria. Todo el inventario se pre-normaliza una sola vez al cargar,
 * así cada tecla solo hace comparaciones de texto simples (unos pocos ms aun con
 * decenas de miles de productos).
 */
interface Entrada {
  p: Producto
  nombre: string // nombre normalizado
  codigo: string // código normalizado
  todo: string // nombre + código + columnas extra, normalizado
  palabras?: string[] // se calcula solo si hace falta la búsqueda tolerante
}

export interface Indice {
  entradas: Entrada[] // ordenadas alfabéticamente por nombre
}

export interface Resultado {
  items: Producto[]
  /** true si no hubo coincidencias exactas y se usó la búsqueda tolerante a errores */
  aproximado: boolean
}

const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true })

export function crearIndice(productos: Producto[]): Indice {
  const entradas = productos.map((p) => {
    const nombre = normalize(p.nombre)
    const codigo = normalize(p.codigo)
    const extra = Object.values(p.extra).join(' ')
    return { p, nombre, codigo, todo: normalize(`${p.nombre} ${p.codigo} ${extra}`) }
  })
  entradas.sort((a, b) => collator.compare(a.p.nombre, b.p.nombre))
  return { entradas }
}

function empiezaPalabra(texto: string, t: string): boolean {
  return texto.startsWith(t) || texto.includes(' ' + t)
}

function puntaje(e: Entrada, q: string, tokens: string[]): number {
  let s = 0
  if (e.codigo && e.codigo === q) s += 1000
  else if (e.codigo && e.codigo.startsWith(q)) s += 400
  if (e.nombre.startsWith(q)) s += 300
  else if (e.nombre.includes(q)) s += 100
  for (const t of tokens) {
    if (empiezaPalabra(e.nombre, t)) s += 20
    else if (e.nombre.includes(t)) s += 8
  }
  // el primer término escrito pesa un poco más ("tubo pvc" → primero los tubos)
  if (tokens.length > 1 && e.nombre.startsWith(normalize(q).split(' ')[0])) s += 30
  return s
}

export function buscar(indice: Indice, consulta: string): Resultado {
  const q = normalize(consulta)
  const tokens = tokenize(consulta)
  if (tokens.length === 0) return { items: indice.entradas.map((e) => e.p), aproximado: false }

  const encontrados: { e: Entrada; s: number }[] = []
  for (const e of indice.entradas) {
    let ok = true
    for (const t of tokens) {
      if (!e.todo.includes(t)) {
        ok = false
        break
      }
    }
    if (ok) encontrados.push({ e, s: puntaje(e, q, tokens) })
  }

  if (encontrados.length > 0) {
    // sort estable: a igual puntaje se mantiene el orden alfabético
    encontrados.sort((a, b) => b.s - a.s)
    return { items: encontrados.map((x) => x.e.p), aproximado: false }
  }

  return { items: buscarAproximado(indice, tokens), aproximado: true }
}

/* ---------- Búsqueda tolerante a errores de escritura ---------- */

/** Distancia de edición con corte temprano: devuelve > max si se pasa. */
function distancia(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev = new Array(b.length + 1)
  let cur = new Array(b.length + 1)
  for (let j = 0; j <= b.length; j++) prev[j] = j
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i
    let minFila = cur[0]
    for (let j = 1; j <= b.length; j++) {
      const costo = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + costo)
      if (cur[j] < minFila) minFila = cur[j]
    }
    if (minFila > max) return max + 1
    ;[prev, cur] = [cur, prev]
  }
  return prev[b.length]
}

function tokenParecido(t: string, palabras: string[]): number {
  // palabras cortas o con números deben coincidir tal cual
  if (t.length < 4 || /\d/.test(t)) return palabras.some((w) => w.includes(t)) ? 0 : -1
  const max = t.length >= 7 ? 2 : 1
  let mejor = -1
  for (const w of palabras) {
    if (w.includes(t)) return 0
    const d = Math.min(distancia(t, w, max), distancia(t, w.slice(0, t.length), max))
    if (d <= max && (mejor === -1 || d < mejor)) mejor = d
  }
  return mejor
}

function buscarAproximado(indice: Indice, tokens: string[]): Producto[] {
  const encontrados: { p: Producto; d: number }[] = []
  for (const e of indice.entradas) {
    const palabras = (e.palabras ??= e.todo.split(' '))
    let total = 0
    let ok = true
    for (const t of tokens) {
      const d = tokenParecido(t, palabras)
      if (d < 0) {
        ok = false
        break
      }
      total += d
    }
    if (ok) encontrados.push({ p: e.p, d: total })
  }
  encontrados.sort((a, b) => a.d - b.d)
  return encontrados.map((x) => x.p)
}
