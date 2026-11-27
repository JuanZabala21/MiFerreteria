import { useState } from 'react'
import {
  describirFecha,
  diasDesde,
  enBolivares,
  formatearMonto,
  formatearPrecio,
  formatearTasa,
  nombreTasa,
  parsearPrecio,
  tasaElegida,
} from '../lib/format'
import type { Ajustes, Producto } from '../lib/types'
import { IconoAtras, IconoBasura, IconoLapiz } from './Iconos'
import { ModalEliminar } from './ModalEliminar'

interface Props {
  producto: Producto
  ajustes: Ajustes
  onCerrar: () => void
  onGuardar: (p: Producto) => Promise<void>
  onEliminar: (p: Producto) => Promise<void>
}

export function Detalle({ producto, ajustes, onCerrar, onGuardar, onEliminar }: Props) {
  const [eliminando, setEliminando] = useState(false)
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState('')
  const [guardando, setGuardando] = useState(false)
  const nuevo = parsearPrecio(texto)
  const extras = Object.entries(producto.extra)
  const bs = enBolivares(producto.precio, ajustes)
  const tasa = tasaElegida(ajustes)
  const fechaTasa = ajustes.tasaFecha ? describirFecha(ajustes.tasaFecha) : null // "hoy", "ayer" o dd/mm/aaaa
  const tasaVieja = ajustes.tasaFecha !== null && diasDesde(ajustes.tasaFecha) > 0

  async function guardar() {
    if (nuevo === null) return
    setGuardando(true)
    try {
      await onGuardar({ ...producto, precio: nuevo })
      setEditando(false)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="animar-subir fixed inset-0 z-20 flex flex-col bg-papel">
      <div className="pt-seguro flex items-center bg-marca px-2 pb-2">
        <button
          onClick={onCerrar}
          className="flex h-14 items-center gap-1 rounded-xl pr-4 pl-1 text-lg font-semibold text-white active:bg-white/10"
        >
          <IconoAtras className="h-8 w-8" /> Volver
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pt-6 pb-6">
        <h2 className="text-[1.7rem] leading-tight font-bold select-text">{producto.nombre}</h2>
        {producto.codigo && <div className="mt-2 text-lg text-stone-600 select-text">Código: {producto.codigo}</div>}

        <div className="mt-6 rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-stone-200">
          <div className="text-base font-semibold tracking-widest text-stone-500 uppercase">Precio</div>
          <div
            className={`num mt-1 font-black ${
              producto.precio === null ? 'text-3xl text-stone-400' : 'text-[3.2rem] leading-none text-precio'
            }`}
          >
            {formatearPrecio(producto.precio, ajustes)}
          </div>

          {bs !== null && tasa !== null && (
            <div className="mt-5 space-y-3 border-t border-stone-200 pt-4">
              <div className="text-base font-semibold tracking-widest text-stone-500 uppercase">En bolívares</div>
              <div className="num text-[2.3rem] leading-none font-extrabold text-tinta">{formatearMonto(bs, 'Bs', ajustes)}</div>
              <div
                className={`rounded-xl px-3 py-2 text-sm ${
                  tasaVieja ? 'bg-amber-50 font-semibold text-aviso' : 'bg-stone-100 text-stone-500'
                }`}
              >
                <div className="num">
                  Tasa {nombreTasa(ajustes)}: <span className="whitespace-nowrap">Bs {formatearTasa(tasa, ajustes)}</span>
                </div>
                {fechaTasa && <div>Actualizada {/^\d/.test(fechaTasa) ? `el ${fechaTasa}` : fechaTasa}</div>}
                {tasaVieja && <div className="mt-0.5">Actualícela en Ajustes</div>}
              </div>
            </div>
          )}
        </div>

        {extras.length > 0 && (
          <dl className="mt-6 divide-y divide-stone-200 rounded-2xl bg-white px-5 shadow-sm ring-1 ring-stone-200">
            {extras.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-3.5 text-lg">
                <dt className="text-stone-500">{k}</dt>
                <dd className="text-right font-medium select-text">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        {!editando ? (
          <button
            onClick={() => {
              setTexto(producto.precio === null ? '' : String(producto.precio).replace('.', ajustes.miles === 'punto' ? ',' : '.'))
              setEditando(true)
            }}
            className="mt-8 flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-stone-300 text-lg font-semibold text-stone-700 active:bg-stone-200"
          >
            <IconoLapiz className="h-6 w-6" /> Cambiar precio
          </button>
        ) : (
          <div className="mt-8 rounded-2xl bg-white p-5 shadow-sm ring-2 ring-marca">
            <label className="text-lg font-semibold" htmlFor="nuevo-precio">
              Nuevo precio
            </label>
            <input
              id="nuevo-precio"
              autoFocus
              inputMode="decimal"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && guardar()}
              className="num mt-2 h-16 w-full rounded-xl border-2 border-stone-300 px-4 text-3xl font-bold outline-none focus:border-marca"
            />
            {texto && (
              <div className="mt-2 text-lg text-stone-600">
                {nuevo === null ? 'Escriba solo números' : <>Quedará en: <b className="text-precio">{formatearPrecio(nuevo, ajustes)}</b></>}
              </div>
            )}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                onClick={() => setEditando(false)}
                className="h-14 rounded-xl bg-stone-200 text-lg font-semibold active:bg-stone-300"
              >
                Cancelar
              </button>
              <button
                onClick={guardar}
                disabled={nuevo === null || guardando}
                className="h-14 rounded-xl bg-marca text-lg font-bold text-white active:bg-marca-oscuro disabled:opacity-40"
              >
                {guardando ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </div>
        )}

        {!editando && (
          <button
            onClick={() => setEliminando(true)}
            className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-red-300 text-lg font-semibold text-red-700 active:bg-red-50"
          >
            <IconoBasura className="h-6 w-6" /> Eliminar producto
          </button>
        )}
      </div>

      {eliminando && (
        <ModalEliminar
          titulo="¿Eliminar este producto?"
          onCancelar={() => setEliminando(false)}
          onConfirmar={() => onEliminar(producto)}
        >
          <div className="rounded-xl bg-stone-100 p-3">
            <div className="font-semibold">{producto.nombre}</div>
            <div className="num text-base text-stone-600">
              {formatearPrecio(producto.precio, ajustes)}
              {producto.codigo && <> · Cód. {producto.codigo}</>}
            </div>
          </div>
        </ModalEliminar>
      )}
    </div>
  )
}
