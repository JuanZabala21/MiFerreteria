import { useMemo, useState } from 'react'
import { convertir, detectarMapeo, type Hoja, type Mapeo } from '../lib/excel'
import { formatearCantidad, formatearPrecio } from '../lib/format'
import type { Ajustes, NuevoProducto } from '../lib/types'

interface Props {
  hojas: Hoja[]
  nombreArchivo: string
  totalActual: number
  ajustes: Ajustes
  onCancelar: () => void
  onConfirmar: (productos: NuevoProducto[]) => Promise<void>
}

export function Importar({ hojas, nombreArchivo, totalActual, ajustes, onCancelar, onConfirmar }: Props) {
  const [iHoja, setIHoja] = useState(() => {
    // por defecto la hoja con más filas
    let mejor = 0
    hojas.forEach((h, i) => h.filas.length > hojas[mejor].filas.length && (mejor = i))
    return mejor
  })
  const hoja = hojas[iHoja]
  const [mapeo, setMapeo] = useState<Mapeo>(() => detectarMapeo(hoja))
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const productos = useMemo(() => convertir(hoja, mapeo), [hoja, mapeo])
  const sinPrecio = productos.filter((p) => p.precio === null).length
  const valido = mapeo.nombre >= 0 && mapeo.precio >= 0 && productos.length > 0

  function cambiarHoja(i: number) {
    setIHoja(i)
    setMapeo(detectarMapeo(hojas[i]))
  }

  async function confirmar() {
    const msg =
      totalActual > 0
        ? `Se borrarán los ${formatearCantidad(totalActual)} productos actuales y se cargarán ${formatearCantidad(productos.length)} nuevos.\n\n¿Continuar?`
        : `Se cargarán ${formatearCantidad(productos.length)} productos. ¿Continuar?`
    if (!window.confirm(msg)) return
    setGuardando(true)
    setError('')
    try {
      await onConfirmar(productos)
    } catch (e) {
      setError(`No se pudo guardar: ${e instanceof Error ? e.message : String(e)}`)
      setGuardando(false)
    }
  }

  const extras = hoja.encabezados
    .map((h, i) => ({ h, i }))
    .filter(({ i }) => i !== mapeo.nombre && i !== mapeo.precio && i !== mapeo.codigo)
  const alternarOculta = (i: number) =>
    setMapeo({
      ...mapeo,
      ocultas: mapeo.ocultas.includes(i) ? mapeo.ocultas.filter((x) => x !== i) : [...mapeo.ocultas, i],
    })

  const selector = (campo: 'nombre' | 'precio' | 'codigo', etiqueta: string, opcional = false) => (
    <label className="block">
      <span className="text-base font-semibold text-stone-700">{etiqueta}</span>
      <select
        value={mapeo[campo]}
        onChange={(e) => setMapeo({ ...mapeo, [campo]: Number(e.target.value) })}
        className="mt-1 h-13 w-full rounded-xl border-2 border-stone-300 bg-white px-3 text-lg outline-none focus:border-marca"
      >
        {opcional ? <option value={-1}>— No usar —</option> : mapeo[campo] < 0 && <option value={-1}>— Elegir —</option>}
        {hoja.encabezados.map((h, i) => (
          <option key={i} value={i}>
            {h}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
        <div className="text-sm text-stone-500">Archivo</div>
        <div className="truncate text-lg font-semibold">{nombreArchivo}</div>
        {hojas.length > 1 && (
          <label className="mt-3 block">
            <span className="text-base font-semibold text-stone-700">Hoja del Excel</span>
            <select
              value={iHoja}
              onChange={(e) => cambiarHoja(Number(e.target.value))}
              className="mt-1 h-13 w-full rounded-xl border-2 border-stone-300 bg-white px-3 text-lg"
            >
              {hojas.map((h, i) => (
                <option key={h.nombre} value={i}>
                  {h.nombre} ({formatearCantidad(h.filas.length)} filas)
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
        <p className="text-base text-stone-600">Revise qué columna del Excel corresponde a cada dato:</p>
        {selector('nombre', 'Nombre / descripción del producto')}
        {selector('precio', 'Precio de venta')}
        {selector('codigo', 'Código (opcional)', true)}
      </div>

      {extras.length > 0 && (
        <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
          <div className="text-base font-semibold text-stone-700">Otros datos a mostrar</div>
          <p className="mb-3 text-sm text-stone-500">
            Se ven al abrir cada producto. Toque para ocultar los que un cliente no debería ver (como el costo).
          </p>
          <div className="flex flex-wrap gap-2">
            {extras.map(({ h, i }) => {
              const visible = !mapeo.ocultas.includes(i)
              return (
                <button
                  key={i}
                  onClick={() => alternarOculta(i)}
                  className={`min-h-11 rounded-full px-4 text-base font-medium ring-2 ${
                    visible ? 'bg-marca text-white ring-marca' : 'bg-white text-stone-400 line-through ring-stone-300'
                  }`}
                >
                  {visible ? '✓ ' : ''}
                  {h}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
        <div className="mb-2 text-base font-semibold text-stone-700">Así se verán:</div>
        <ul className="divide-y divide-stone-100">
          {productos.slice(0, 5).map((p, i) => (
            <li key={i} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 truncate">{p.nombre}</span>
              <span className="num shrink-0 font-bold text-precio">{formatearPrecio(p.precio, ajustes)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 rounded-xl bg-stone-100 p-3 text-base">
          <b>{formatearCantidad(productos.length)}</b> productos encontrados
          {sinPrecio > 0 && (
            <div className="text-aviso">
              {formatearCantidad(sinPrecio)} sin precio (aparecerán como "Sin precio")
            </div>
          )}
        </div>
      </div>

      {error && <div className="rounded-xl bg-red-100 p-4 text-red-800">{error}</div>}

      <div className="grid grid-cols-2 gap-3">
        <button onClick={onCancelar} disabled={guardando} className="h-14 rounded-xl bg-stone-200 text-lg font-semibold">
          Cancelar
        </button>
        <button
          onClick={confirmar}
          disabled={!valido || guardando}
          className="h-14 rounded-xl bg-marca text-lg font-bold text-white active:bg-marca-oscuro disabled:opacity-40"
        >
          {guardando ? 'Guardando…' : 'Cargar'}
        </button>
      </div>
    </div>
  )
}
