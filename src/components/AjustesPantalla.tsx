import { useEffect, useRef, useState } from 'react'
import { leerArchivo, type Hoja } from '../lib/excel'
import { formatearCantidad, formatearPrecio } from '../lib/format'
import type { Indice } from '../lib/search'
import type { Ajustes, NuevoProducto } from '../lib/types'
import { useAtras } from '../lib/atras'
import { IconoAtras, IconoBasura, IconoExcel } from './Iconos'
import { Importar } from './Importar'
import { EliminarProductos } from './EliminarProductos'
import { ModalEliminar } from './ModalEliminar'
import { TasasBCV } from './TasasBCV'
import { AjustesPagos } from './AjustesPagos'

interface Props {
  ajustes: Ajustes
  total: number
  indice: Indice
  onCambiarAjustes: (a: Ajustes) => void
  onImportar: (productos: NuevoProducto[]) => Promise<void>
  onEliminar: (ids: number[]) => Promise<void>
  onBorrarTodo: () => Promise<void>
  onVolver: () => void
  /** abrir Ajustes ya desplazado hasta esta sección */
  seccion?: 'pagos'
}

const TIPOS_EXCEL =
  '.xlsx,.xls,.xlsm,.ods,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/vnd.oasis.opendocument.spreadsheet,text/csv,text/comma-separated-values'

export function AjustesPantalla(props: Props) {
  const { ajustes, total, indice, onCambiarAjustes, onImportar, onEliminar, onBorrarTodo, onVolver, seccion } = props
  useEffect(() => {
    if (seccion) document.getElementById(`seccion-${seccion}`)?.scrollIntoView({ block: 'start' })
  }, [seccion])
  const archivo = useRef<HTMLInputElement>(null)
  const [hojas, setHojas] = useState<Hoja[] | null>(null)
  const [nombreArchivo, setNombreArchivo] = useState('')
  const [leyendo, setLeyendo] = useState(false)
  const [error, setError] = useState('')
  const [eliminando, setEliminando] = useState(false) // subpantalla "Eliminar productos"
  const [borrandoTodo, setBorrandoTodo] = useState(false) // confirmación "Borrar todo"

  // botón "atrás" de Android dentro de las subpantallas
  useAtras(hojas !== null, () => setHojas(null))
  useAtras(eliminando, () => setEliminando(false))
  const titulo = hojas ? 'Cargar inventario' : eliminando ? 'Eliminar productos' : 'Ajustes'
  const volver = hojas ? () => setHojas(null) : eliminando ? () => setEliminando(false) : onVolver

  async function elegirArchivo(f: File | undefined) {
    if (!f) return
    setError('')
    setLeyendo(true)
    try {
      const h = await leerArchivo(f)
      if (h.length === 0) throw new Error('El archivo no tiene datos.')
      setNombreArchivo(f.name)
      setHojas(h)
    } catch (e) {
      setError(`No se pudo leer el archivo. ${e instanceof Error ? e.message : ''}`)
    } finally {
      setLeyendo(false)
      if (archivo.current) archivo.current.value = ''
    }
  }

  const cambiar = <K extends keyof Ajustes>(k: K, v: Ajustes[K]) => onCambiarAjustes({ ...ajustes, [k]: v })
  const opcion = (activo: boolean) =>
    `h-14 rounded-xl text-lg font-semibold ring-2 ${activo ? 'bg-marca text-white ring-marca' : 'bg-white text-stone-700 ring-stone-300'}`

  return (
    <div className="flex h-full flex-col">
      <div className="pt-seguro flex items-center bg-marca px-2 pb-2">
        <button
          onClick={volver}
          className="flex h-14 items-center gap-1 rounded-xl pr-4 pl-1 text-lg font-semibold text-white active:bg-white/10"
        >
          <IconoAtras className="h-8 w-8" /> {titulo}
        </button>
      </div>

      {eliminando ? (
        <EliminarProductos
          indice={indice}
          ajustes={ajustes}
          onEliminar={async (ids) => {
            await onEliminar(ids)
            if (ids.length >= total) setEliminando(false)
          }}
        />
      ) : (
      <div className="pb-seguro flex-1 space-y-6 overflow-y-auto px-4 pt-5">
        {hojas ? (
          <Importar
            hojas={hojas}
            nombreArchivo={nombreArchivo}
            totalActual={total}
            ajustes={ajustes}
            onCancelar={() => setHojas(null)}
            onConfirmar={async (p) => {
              await onImportar(p)
              setHojas(null)
            }}
          />
        ) : (
          <>
            <section>
              <h2 className="mb-2 px-1 text-sm font-bold tracking-widest text-stone-500 uppercase">Inventario</h2>
              <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
                <p className="text-lg">
                  Hay <b>{formatearCantidad(total)}</b> productos guardados en este teléfono.
                </p>
                <button
                  onClick={() => archivo.current?.click()}
                  disabled={leyendo}
                  className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-marca text-lg font-bold text-white active:bg-marca-oscuro disabled:opacity-50"
                >
                  <IconoExcel className="h-6 w-6" />
                  {leyendo ? 'Leyendo archivo…' : 'Cargar desde Excel'}
                </button>
                <input
                  ref={archivo}
                  type="file"
                  accept={TIPOS_EXCEL}
                  className="hidden"
                  onChange={(e) => elegirArchivo(e.target.files?.[0])}
                />
                {error && <div className="mt-3 rounded-xl bg-red-100 p-3 text-red-800">{error}</div>}
                <p className="mt-3 text-sm text-stone-500">
                  Al cargar un Excel nuevo se reemplaza todo el inventario. Primero verá una vista previa.
                </p>
              </div>
            </section>

            <section>
              <h2 className="mb-2 px-1 text-sm font-bold tracking-widest text-stone-500 uppercase">Tasas BCV</h2>
              <TasasBCV ajustes={ajustes} onGuardar={onCambiarAjustes} />
            </section>

            <section id="seccion-pagos" className="scroll-mt-4">
              <h2 className="mb-2 px-1 text-sm font-bold tracking-widest text-stone-500 uppercase">Formas de pago</h2>
              <AjustesPagos ajustes={ajustes} onGuardar={onCambiarAjustes} />
            </section>

            <section>
              <h2 className="mb-2 px-1 text-sm font-bold tracking-widest text-stone-500 uppercase">Tamaño de letra</h2>
              <div className="grid grid-cols-3 gap-3">
                {([16, 18, 21] as const).map((t, i) => (
                  <button key={t} onClick={() => cambiar('letra', t)} className={opcion(ajustes.letra === t)}>
                    <span style={{ fontSize: `${[0.9, 1.15, 1.45][i]}rem` }}>Aa</span>
                  </button>
                ))}
              </div>
            </section>

            <section>
              <h2 className="mb-2 px-1 text-sm font-bold tracking-widest text-stone-500 uppercase">Formato de precios</h2>
              <div className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
                <label className="block">
                  <span className="text-base font-semibold text-stone-700">Símbolo de moneda</span>
                  <input
                    value={ajustes.moneda}
                    onChange={(e) => cambiar('moneda', e.target.value.slice(0, 5))}
                    placeholder="$"
                    className="mt-1 h-13 w-full rounded-xl border-2 border-stone-300 px-3 text-lg outline-none focus:border-marca"
                  />
                </label>
                <div>
                  <span className="text-base font-semibold text-stone-700">Separador de miles</span>
                  <div className="mt-1 grid grid-cols-2 gap-3">
                    <button onClick={() => cambiar('miles', 'punto')} className={opcion(ajustes.miles === 'punto')}>
                      1.234,50
                    </button>
                    <button onClick={() => cambiar('miles', 'coma')} className={opcion(ajustes.miles === 'coma')}>
                      1,234.50
                    </button>
                  </div>
                </div>
                <div>
                  <span className="text-base font-semibold text-stone-700">Decimales</span>
                  <div className="mt-1 grid grid-cols-3 gap-3">
                    {(
                      [
                        ['auto', 'Auto'],
                        ['0', 'Nunca'],
                        ['2', 'Siempre'],
                      ] as const
                    ).map(([v, t]) => (
                      <button key={v} onClick={() => cambiar('decimales', v)} className={opcion(ajustes.decimales === v)}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl bg-stone-100 p-3 text-center text-lg">
                  Ejemplo: <b className="num text-precio">{formatearPrecio(12500, ajustes)}</b> ·{' '}
                  <b className="num text-precio">{formatearPrecio(3.5, ajustes)}</b>
                </div>
              </div>
            </section>

            <section>
              <h2 className="mb-2 px-1 text-sm font-bold tracking-widest text-red-700 uppercase">Eliminar</h2>
              <div className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-red-200">
                <button
                  onClick={() => setEliminando(true)}
                  disabled={total === 0}
                  className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border-2 border-red-300 text-lg font-semibold text-red-700 active:bg-red-50 disabled:opacity-40"
                >
                  <IconoBasura className="h-6 w-6" /> Eliminar productos…
                </button>
                <button
                  onClick={() => setBorrandoTodo(true)}
                  disabled={total === 0}
                  className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-red-700 text-lg font-bold text-white active:bg-red-800 disabled:opacity-40"
                >
                  <IconoBasura className="h-6 w-6" /> Borrar todo el inventario
                </button>
                <p className="text-sm text-stone-500">Siempre se pedirá escribir «Eliminar» para confirmar.</p>
              </div>
            </section>

            <p className="pb-4 text-center text-sm text-stone-400">Isaferca · v1.6 · todo se guarda solo en este teléfono</p>
          </>
        )}
      </div>
      )}

      {borrandoTodo && (
        <ModalEliminar
          titulo="¿Borrar todo el inventario?"
          onCancelar={() => setBorrandoTodo(false)}
          onConfirmar={async () => {
            await onBorrarTodo()
            setBorrandoTodo(false)
          }}
        >
          Se eliminarán los <b>{formatearCantidad(total)} productos</b> guardados en este teléfono. Después podrá cargar un
          Excel nuevo.
        </ModalEliminar>
      )}
    </div>
  )
}
