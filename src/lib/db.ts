import { Capacitor } from '@capacitor/core'
import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite'
import { AJUSTES_INICIALES, type Ajustes, type NuevoProducto, type Producto } from './types'

/**
 * Almacenamiento:
 *  - En el teléfono (Android) se usa SQLite nativo.
 *  - En el navegador (solo para desarrollo en el PC) se usa localStorage.
 */
interface Almacen {
  cargarProductos(): Promise<Producto[]>
  reemplazarProductos(items: NuevoProducto[]): Promise<void>
  actualizarProducto(p: Producto): Promise<void>
  /** Inserta un producto nuevo y lo devuelve con su id asignado. */
  agregarProducto(p: NuevoProducto): Promise<Producto>
  eliminarProductos(ids: number[]): Promise<void>
  borrarTodo(): Promise<void>
  cargarAjustes(): Promise<Ajustes>
  guardarAjustes(a: Ajustes): Promise<void>
}

/* ------------------------------ SQLite (Android) ------------------------------ */

const DB_NAME = 'ferreteria'
const MIGRACION_PAGO_MOVIL = 'migracion_pago_movil_predeterminado_v1'

function completarAjustes(config: Partial<Ajustes>): Ajustes {
  return {
    ...AJUSTES_INICIALES,
    ...config,
    pagoMovil: { ...AJUSTES_INICIALES.pagoMovil, ...config.pagoMovil },
    binance: { ...AJUSTES_INICIALES.binance, ...config.binance },
  }
}

function pagoMovilVacio(pago: Ajustes['pagoMovil'] | undefined): boolean {
  return !pago?.qr && ![pago?.banco, pago?.telefono, pago?.cedula, pago?.titular].some((valor) => valor?.trim())
}

class AlmacenSQLite implements Almacen {
  /**
   * Una sola apertura compartida: si varias consultas piden la conexión a la vez
   * (p. ej. productos y ajustes al iniciar), todas esperan la misma promesa en vez
   * de intentar crear la conexión dos veces ("Connection already exists").
   */
  private abriendo: Promise<SQLiteDBConnection> | null = null

  private conexion(): Promise<SQLiteDBConnection> {
    this.abriendo ??= this.abrir().catch((e) => {
      this.abriendo = null // permitir reintentar si falló
      throw e
    })
    return this.abriendo
  }

  private async abrir(): Promise<SQLiteDBConnection> {
    const sqlite = new SQLiteConnection(CapacitorSQLite)
    await sqlite.checkConnectionsConsistency().catch(() => undefined)
    const existe = (await sqlite.isConnection(DB_NAME, false)).result
    const db = existe
      ? await sqlite.retrieveConnection(DB_NAME, false)
      : await sqlite.createConnection(DB_NAME, false, 'no-encryption', 1, false)
    if (!(await db.isDBOpen()).result) await db.open()
    await db.execute(`
      CREATE TABLE IF NOT EXISTS productos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        codigo TEXT NOT NULL DEFAULT '',
        nombre TEXT NOT NULL,
        precio REAL,
        extra TEXT NOT NULL DEFAULT '{}'
      );
      CREATE TABLE IF NOT EXISTS ajustes (
        clave TEXT PRIMARY KEY,
        valor TEXT NOT NULL
      );
    `)
    return db
  }

  async cargarProductos(): Promise<Producto[]> {
    const db = await this.conexion()
    const res = await db.query('SELECT id, codigo, nombre, precio, extra FROM productos')
    return (res.values ?? []).map((r) => ({
      id: r.id,
      codigo: r.codigo ?? '',
      nombre: r.nombre ?? '',
      precio: r.precio ?? null,
      extra: leerJSON(r.extra),
    }))
  }

  async reemplazarProductos(items: NuevoProducto[]): Promise<void> {
    const db = await this.conexion()
    const filas = items.map((p) => [p.codigo, p.nombre, p.precio, JSON.stringify(p.extra)])
    const set: { statement: string; values: unknown[] }[] = [
      { statement: 'DELETE FROM productos', values: [] },
      { statement: "DELETE FROM sqlite_sequence WHERE name = 'productos'", values: [] },
    ]
    // por bloques para no mandar un único mensaje gigante al lado nativo
    const BLOQUE = 2000
    for (let i = 0; i < filas.length; i += BLOQUE) {
      set.push({
        statement: 'INSERT INTO productos (codigo, nombre, precio, extra) VALUES (?, ?, ?, ?)',
        values: filas.slice(i, i + BLOQUE),
      })
    }
    // todo dentro de una transacción: si algo falla, el inventario anterior queda intacto
    await db.executeSet(set as never, true)
  }

  async actualizarProducto(p: Producto): Promise<void> {
    const db = await this.conexion()
    await db.run('UPDATE productos SET codigo = ?, nombre = ?, precio = ?, extra = ? WHERE id = ?', [
      p.codigo,
      p.nombre,
      p.precio,
      JSON.stringify(p.extra),
      p.id,
    ])
  }

  async agregarProducto(p: NuevoProducto): Promise<Producto> {
    const db = await this.conexion()
    const res = await db.run('INSERT INTO productos (codigo, nombre, precio, extra) VALUES (?, ?, ?, ?)', [
      p.codigo,
      p.nombre,
      p.precio,
      JSON.stringify(p.extra),
    ])
    const id = res.changes?.lastId
    if (!id) throw new Error('No se pudo obtener el id del producto nuevo')
    return { ...p, id }
  }

  async eliminarProductos(ids: number[]): Promise<void> {
    if (ids.length === 0) return
    const db = await this.conexion()
    // una sola transacción: se borran todos o ninguno
    await db.executeSet([{ statement: 'DELETE FROM productos WHERE id = ?', values: ids.map((id) => [id]) }] as never, true)
  }

  async borrarTodo(): Promise<void> {
    await this.reemplazarProductos([])
  }

  async cargarAjustes(): Promise<Ajustes> {
    const db = await this.conexion()
    const res = await db.query("SELECT valor FROM ajustes WHERE clave = 'ajustes'")
    const valor = res.values?.[0]?.valor
    if (!valor) return AJUSTES_INICIALES

    const config = leerJSON(valor) as Partial<Ajustes>
    const ajustes = completarAjustes(config)
    const migracion = await db.query('SELECT valor FROM ajustes WHERE clave = ?', [MIGRACION_PAGO_MOVIL])
    if (migracion.values?.[0]?.valor !== '1') {
      if (pagoMovilVacio(config.pagoMovil)) ajustes.pagoMovil = AJUSTES_INICIALES.pagoMovil
      await this.guardarAjustes(ajustes)
    }
    return ajustes
  }

  async guardarAjustes(a: Ajustes): Promise<void> {
    const db = await this.conexion()
    await db.executeSet(
      [
        { statement: "INSERT OR REPLACE INTO ajustes (clave, valor) VALUES ('ajustes', ?)", values: [JSON.stringify(a)] },
        {
          statement: 'INSERT OR REPLACE INTO ajustes (clave, valor) VALUES (?, ?)',
          values: [MIGRACION_PAGO_MOVIL, '1'],
        },
      ] as never,
      true,
    )
  }
}

/* ------------------------- localStorage (navegador / PC) ------------------------- */

class AlmacenWeb implements Almacen {
  async cargarProductos(): Promise<Producto[]> {
    // atajo de desarrollo: http://localhost:5173/?vacio muestra la bienvenida sin borrar nada
    if (new URLSearchParams(location.search).has('vacio')) return []
    return this.leerTodos()
  }
  private leerTodos(): Producto[] {
    const v = leerJSON(localStorage.getItem('productos'))
    return Array.isArray(v) ? v : []
  }
  async reemplazarProductos(items: NuevoProducto[]): Promise<void> {
    const conId = items.map((p, i) => ({ ...p, id: i + 1 }))
    localStorage.setItem('productos', JSON.stringify(conId))
  }
  async actualizarProducto(p: Producto): Promise<void> {
    const todos = this.leerTodos()
    localStorage.setItem('productos', JSON.stringify(todos.map((x) => (x.id === p.id ? p : x))))
  }
  async agregarProducto(p: NuevoProducto): Promise<Producto> {
    const todos = this.leerTodos()
    const nuevo = { ...p, id: todos.reduce((m, x) => Math.max(m, x.id), 0) + 1 }
    localStorage.setItem('productos', JSON.stringify([...todos, nuevo]))
    return nuevo
  }
  async eliminarProductos(ids: number[]): Promise<void> {
    const borrar = new Set(ids)
    localStorage.setItem('productos', JSON.stringify(this.leerTodos().filter((x) => !borrar.has(x.id))))
  }
  async borrarTodo(): Promise<void> {
    localStorage.setItem('productos', '[]')
  }
  async cargarAjustes(): Promise<Ajustes> {
    const valor = localStorage.getItem('ajustes')
    if (!valor) return AJUSTES_INICIALES

    const config = leerJSON(valor) as Partial<Ajustes>
    const ajustes = completarAjustes(config)
    if (localStorage.getItem(MIGRACION_PAGO_MOVIL) !== '1') {
      if (pagoMovilVacio(config.pagoMovil)) ajustes.pagoMovil = AJUSTES_INICIALES.pagoMovil
      await this.guardarAjustes(ajustes)
    }
    return ajustes
  }
  async guardarAjustes(a: Ajustes): Promise<void> {
    localStorage.setItem('ajustes', JSON.stringify(a))
    localStorage.setItem(MIGRACION_PAGO_MOVIL, '1')
  }
}

function leerJSON(texto: string | null | undefined): any {
  if (!texto) return {}
  try {
    return JSON.parse(texto)
  } catch {
    return {}
  }
}

export const almacen: Almacen = Capacitor.isNativePlatform() ? new AlmacenSQLite() : new AlmacenWeb()
