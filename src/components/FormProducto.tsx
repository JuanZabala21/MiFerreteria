import { useMemo, useRef, useState } from 'react'
import { normalize } from '../lib/normalize'
import { enBolivares, formatearMonto, formatearPrecio, parsearPrecio } from '../lib/format'
import type { Ajustes, NuevoProducto, Producto } from '../lib/types'
import { useAtras } from '../lib/atras'
import { IconoAtras, IconoCheck } from './Iconos'

interface Props {
  ajustes: Ajustes
  productos: Producto[]
  /** Columnas extra del Excel (Marca, Unidad...) para ofrecerlas como campos opcionales */
  camposExtra: string[]
  onGuardar: (p: NuevoProducto, otro: boolean) => Promise<void>
  onCerrar: () => void
}

export function FormProducto({ ajustes, productos, camposExtra, onGuardar, onCerrar }: Props) {
  const [nombre, setNombre] = useState('')
  const [precio, setPrecio] = useState('')
  const [codigo, setCodigo] = useState('')
  const [extra, setExtra] = useState<Record<string, string>>({})
  const [intento, setIntento] = useState(false) // mostrar errores solo tras intentar guardar
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [agregados, setAgregados] = useState(0)
  const refNombre = useRef<HTMLInputElement>(null)
  const scroll = useRef<HTMLDivElement>(null)

  const valorPrecio = parsearPrecio(precio)
  const faltaNombre = nombre.trim() === ''
  const faltaPrecio = valorPrecio === null
  const sucio = nombre.trim() !== '' || precio.trim() !== '' || codigo.trim() !== '' || Object.values(extra).some((v) => v.trim())

  // avisos (no bloquean): código o nombre repetidos
  const codigoRepetido = useMemo(() => {
    const c = normalize(codigo)
    return c ? productos.find((p) => normalize(p.codigo) === c) : undefined
  }, [codigo, productos])
  const nombreRepetido = useMemo(() => {
    const n = normalize(nombre)
    return n ? productos.find((p) => normalize(p.nombre) === n) : undefined
  }, [nombre, productos])

  function cerrar() {
    if (sucio && !window.confirm('¿Salir sin guardar este producto?')) return
    onCerrar()
  }

  // botón "atrás" de Android: igual que tocar "← Nuevo producto"
  useAtras(true, () => cerrar())

  async function guardar(otro: boolean) {
    setIntento(true)
    if (faltaNombre || faltaPrecio || guardando) return
    setGuardando(true)
    setError('')
    try {
      const limpio: Record<string, string> = {}
      for (const [k, v] of Object.entries(extra)) if (v.trim()) limpio[k] = v.trim()
      await onGuardar(
        { nombre: nombre.trim().replace(/\s+/g, ' '), precio: valorPrecio, codigo: codigo.trim(), extra: limpio },
        otro,
      )
      if (otro) {
        setNombre('')
        setPrecio('')
        setCodigo('')
        setExtra({})
        setIntento(false)
        setAgregados((n) => n + 1)
        scroll.current?.scrollTo({ top: 0 })
        refNombre.current?.focus()
      }
    } catch (e) {
      setError(`No se pudo guardar: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setGuardando(false)
    }
  }

  const bs = enBolivares(valorPrecio, ajustes)
  const entrada = (malo: boolean) =>
    `mt-1 h-14 w-full rounded-xl border-2 px-4 text-xl outline-none ${malo ? 'border-red-500' : 'border-stone-300 focus:border-marca'}`

  return (
    <div className="animar-subir fixed inset-0 z-20 flex flex-col bg-papel">
      <div className="pt-seguro flex items-center bg-marca px-2 pb-2">
        <button
          onClick={cerrar}
          className="flex h-14 items-center gap-1 rounded-xl pr-4 pl-1 text-lg font-semibold text-white active:bg-white/10"
        >
          <IconoAtras className="h-8 w-8" /> Nuevo producto
        </button>
      </div>

      <div ref={scroll} className="pb-seguro flex-1 space-y-5 overflow-y-auto px-4 pt-5">
        {agregados > 0 && (
          <div className="flex items-center gap-2 rounded-xl bg-marca-claro px-4 py-3 text-base font-semibold text-marca">
            <IconoCheck className="h-5 w-5 shrink-0" />
            {agregados === 1 ? 'Producto guardado.' : `${agregados} productos guardados.`} Puede agregar otro.
          </div>
        )}

        <div className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
          <label className="block">
            <span className="text-base font-semibold text-stone-700">Nombre del producto *</span>
            <input
              ref={refNombre}
              autoFocus
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              autoCapitalize="sentences"
              autoComplete="off"
              placeholder="Ej.: Tornillo drywall 1/2"
              className={entrada(intento && faltaNombre)}
            />
            {intento && faltaNombre && <span className="mt-1 block text-sm text-red-700">Escriba el nombre del producto</span>}
            {nombreRepetido && (
              <span className="mt-1 block text-sm text-aviso">Ya existe un producto con este mismo nombre.</span>
            )}
          </label>

          <label className="block">
            <span className="text-base font-semibold text-stone-700">Precio en dólares *</span>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-4 mt-0.5 -translate-y-1/2 text-2xl font-bold text-stone-400">
                $
              </span>
              <input
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
                inputMode="decimal"
                autoComplete="off"
                placeholder="0,00"
                className={`num ${entrada(intento && faltaPrecio)} pl-10 text-2xl font-bold placeholder:font-normal placeholder:text-stone-300`}
              />
            </div>
            {intento && faltaPrecio && (
              <span className="mt-1 block text-sm text-red-700">Escriba el precio (solo números, por ejemplo 12,50)</span>
            )}
            {valorPrecio !== null && (
              <span className="mt-1 block text-base text-stone-600">
                Quedará en <b className="num text-precio">{formatearPrecio(valorPrecio, ajustes)}</b>
                {bs !== null && (
                  <>
                    {' '}
                    · <b className="num">{formatearMonto(bs, 'Bs', ajustes)}</b>
                  </>
                )}
              </span>
            )}
          </label>

          <label className="block">
            <span className="text-base font-semibold text-stone-700">Código (opcional)</span>
            <input
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              autoCapitalize="characters"
              autoComplete="off"
              className={entrada(false)}
            />
            {codigoRepetido && (
              <span className="mt-1 block text-sm text-aviso">
                Este código ya lo tiene: <b>{codigoRepetido.nombre}</b>
              </span>
            )}
          </label>
        </div>

        {camposExtra.length > 0 && (
          <div className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
            <div className="text-sm font-bold tracking-widest text-stone-500 uppercase">Otros datos (opcional)</div>
            {camposExtra.map((campo) => (
              <label key={campo} className="block">
                <span className="text-base font-semibold text-stone-700">{campo}</span>
                <input
                  value={extra[campo] ?? ''}
                  onChange={(e) => setExtra({ ...extra, [campo]: e.target.value })}
                  autoComplete="off"
                  className={entrada(false)}
                />
              </label>
            ))}
          </div>
        )}

        {error && <div className="rounded-xl bg-red-100 p-4 text-red-800">{error}</div>}

        <div className="space-y-3 pb-4">
          <button
            onClick={() => guardar(false)}
            disabled={guardando}
            className="h-16 w-full rounded-2xl bg-marca text-xl font-bold text-white active:bg-marca-oscuro disabled:opacity-50"
          >
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
          <button
            onClick={() => guardar(true)}
            disabled={guardando}
            className="h-14 w-full rounded-2xl border-2 border-marca text-lg font-semibold text-marca active:bg-marca-claro disabled:opacity-50"
          >
            Guardar y agregar otro
          </button>
        </div>
      </div>
    </div>
  )
}
