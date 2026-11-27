import * as XLSX from 'xlsx'
import { normalize } from './normalize'
import { parsearPrecio } from './format'
import type { NuevoProducto } from './types'

export interface Hoja {
  nombre: string
  encabezados: string[]
  filas: unknown[][]
}

export interface Mapeo {
  nombre: number // índice de columna, obligatorio
  precio: number // obligatorio
  codigo: number // -1 = sin código
  ocultas: number[] // columnas extra que no se guardan (p. ej. costo)
}

export async function leerArchivo(archivo: File): Promise<Hoja[]> {
  const buffer = await archivo.arrayBuffer()
  const libro = XLSX.read(buffer, { type: 'array', cellDates: false })
  const hojas: Hoja[] = []
  for (const nombre of libro.SheetNames) {
    const datos = XLSX.utils.sheet_to_json<unknown[]>(libro.Sheets[nombre], {
      header: 1,
      raw: true,
      defval: '',
      blankrows: false,
    })
    if (datos.length === 0) continue
    const iEnc = filaEncabezado(datos)
    const ancho = Math.max(...datos.slice(iEnc, iEnc + 50).map((f) => f.length))
    const encabezados = Array.from({ length: ancho }, (_, i) => {
      const t = String(datos[iEnc]?.[i] ?? '').trim()
      return t || `Columna ${letraColumna(i)}`
    })
    const filas = datos.slice(iEnc + 1).filter((f) => f.some((c) => String(c).trim() !== ''))
    if (filas.length > 0) hojas.push({ nombre, encabezados, filas })
  }
  return hojas
}

/** La fila de encabezados es la primera (de las 15 primeras) con 2+ celdas de texto. */
function filaEncabezado(datos: unknown[][]): number {
  for (let i = 0; i < Math.min(15, datos.length); i++) {
    const textos = datos[i].filter((c) => typeof c === 'string' && c.trim() !== '' && parsearPrecio(c) === null)
    if (textos.length >= 2) return i
  }
  return 0
}

function letraColumna(i: number): string {
  let s = ''
  i++
  while (i > 0) {
    const r = (i - 1) % 26
    s = String.fromCharCode(65 + r) + s
    i = Math.floor((i - 1) / 26)
  }
  return s
}

const PISTAS = {
  nombre: ['descripcion', 'nombre', 'producto', 'articulo', 'detalle', 'item', 'concepto', 'material'],
  precio: ['precio venta', 'precio publico', 'pvp', 'p.v.p', 'precio', 'venta', 'valor', 'price', 'costo'],
  codigo: ['codigo', 'cod', 'ref', 'referencia', 'sku', 'clave', 'id', 'item'],
}

function buscarColumna(encabezados: string[], pistas: string[], excluir: number[]): number {
  const norm = encabezados.map(normalize)
  for (const pista of pistas) {
    const i = norm.findIndex((h, idx) => !excluir.includes(idx) && (h === pista || h.startsWith(pista + ' ') || h.includes(pista)))
    if (i >= 0) return i
  }
  return -1
}

export function detectarMapeo(hoja: Hoja): Mapeo {
  const muestra = hoja.filas.slice(0, 200)
  const proporcion = (col: number, prueba: (v: unknown) => boolean) =>
    muestra.filter((f) => prueba(f[col])).length / Math.max(1, muestra.length)
  const esNumero = (v: unknown) => v !== '' && parsearPrecio(v) !== null && !/[a-z]{2,}/i.test(String(v))
  const esTexto = (v: unknown) => typeof v === 'string' && /[a-z]{3,}/i.test(v)

  let precio = buscarColumna(hoja.encabezados, PISTAS.precio, [])
  if (precio >= 0 && proporcion(precio, esNumero) < 0.5) precio = -1
  let nombre = buscarColumna(hoja.encabezados, PISTAS.nombre, [precio])
  let codigo = buscarColumna(hoja.encabezados, PISTAS.codigo, [precio, nombre])

  const columnas = hoja.encabezados.map((_, i) => i)
  if (nombre < 0) {
    // la columna con textos más largos suele ser la descripción
    const largoMedio = (c: number) => muestra.reduce((s, f) => s + (esTexto(f[c]) ? String(f[c]).length : 0), 0)
    nombre = columnas.filter((c) => c !== precio && c !== codigo).sort((a, b) => largoMedio(b) - largoMedio(a))[0] ?? 0
  }
  if (precio < 0) {
    // la última columna mayormente numérica suele ser el precio de venta
    const numericas = columnas.filter((c) => c !== nombre && c !== codigo && proporcion(c, esNumero) > 0.6)
    precio = numericas[numericas.length - 1] ?? -1
  }
  if (codigo === nombre || codigo === precio) codigo = -1
  // datos internos que no conviene que un cliente vea en la pantalla
  const ocultas = hoja.encabezados
    .map((h, i) => (/costo|compra|utilidad|margen|ganancia|proveedor/.test(normalize(h)) ? i : -1))
    .filter((i) => i >= 0 && i !== precio && i !== nombre)
  return { nombre, precio, codigo, ocultas }
}

export function convertir(hoja: Hoja, m: Mapeo): NuevoProducto[] {
  const productos: NuevoProducto[] = []
  for (const fila of hoja.filas) {
    const nombre = String(fila[m.nombre] ?? '').trim().replace(/\s+/g, ' ')
    if (!nombre) continue
    const extra: Record<string, string> = {}
    hoja.encabezados.forEach((enc, i) => {
      if (i === m.nombre || i === m.precio || i === m.codigo || m.ocultas.includes(i)) return
      const v = String(fila[i] ?? '').trim()
      if (v) extra[enc] = v
    })
    productos.push({
      nombre,
      precio: m.precio >= 0 ? parsearPrecio(fila[m.precio]) : null,
      codigo: m.codigo >= 0 ? String(fila[m.codigo] ?? '').trim() : '',
      extra,
    })
  }
  return productos
}
