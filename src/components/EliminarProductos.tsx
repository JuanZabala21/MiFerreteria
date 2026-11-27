import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { buscar, type Indice } from '../lib/search'
import { formatearCantidad, formatearPrecio } from '../lib/format'
import type { Ajustes } from '../lib/types'
import { IconoBasura, IconoBuscar, IconoCerrar, IconoCheck } from './Iconos'
import { ModalEliminar } from './ModalEliminar'

const POR_PAGINA = 50

interface Props {
  indice: Indice
  ajustes: Ajustes
  onEliminar: (ids: number[]) => Promise<void>
}

export function EliminarProductos({ indice, ajustes, onEliminar }: Props) {
  const [consulta, setConsulta] = useState('')
  const [seleccion, setSeleccion] = useState<Set<number>>(new Set())
  const [confirmando, setConfirmando] = useState(false)
  const [visibles, setVisibles] = useState(POR_PAGINA)
  const consultaDiferida = useDeferredValue(consulta)
  const resultado = useMemo(() => buscar(indice, consultaDiferida), [indice, consultaDiferida])
  const lista = useRef<HTMLDivElement>(null)
  const centinela = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setVisibles(POR_PAGINA)
    lista.current?.scrollTo({ top: 0 })
  }, [resultado])

  useEffect(() => {
    const el = centinela.current
    if (!el) return
    const obs = new IntersectionObserver((e) => e[0].isIntersecting && setVisibles((v) => v + POR_PAGINA), {
      root: lista.current,
      rootMargin: '600px',
    })
    obs.observe(el)
    return () => obs.disconnect()
  }, [resultado])

  const items = resultado.items
  const todosMarcados = items.length > 0 && items.every((p) => seleccion.has(p.id))

  function alternar(id: number) {
    setSeleccion((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  function alternarTodos() {
    setSeleccion((s) => {
      const n = new Set(s)
      if (todosMarcados) items.forEach((p) => n.delete(p.id))
      else items.forEach((p) => n.add(p.id))
      return n
    })
  }

  // nombres de los marcados, para mostrarlos en la confirmación
  const marcados = useMemo(
    () => indice.entradas.filter((e) => seleccion.has(e.p.id)).map((e) => e.p),
    [indice, seleccion],
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-stone-200 bg-white px-4 pt-4 pb-3">
        <div className="relative">
          <IconoBuscar className="pointer-events-none absolute top-1/2 left-4 h-6 w-6 -translate-y-1/2 text-stone-400" />
          <input
            ref={input}
            value={consulta}
            onChange={(e) => setConsulta(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && input.current?.blur()}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Buscar producto a eliminar…"
            className="h-14 w-full rounded-xl border-2 border-stone-300 bg-white pr-14 pl-12 text-lg outline-none focus:border-marca [&::-webkit-search-cancel-button]:hidden"
          />
          {consulta && (
            <button
              onClick={() => setConsulta('')}
              className="absolute top-1/2 right-1.5 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-stone-500 active:bg-stone-200"
              aria-label="Borrar búsqueda"
            >
              <IconoCerrar className="h-6 w-6" />
            </button>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-base text-stone-600">
            <b className="text-tinta">{formatearCantidad(items.length)}</b> {items.length === 1 ? 'producto' : 'productos'}
          </span>
          {items.length > 0 && (
            <button
              onClick={alternarTodos}
              className="min-h-11 rounded-lg px-3 text-base font-semibold text-marca active:bg-marca-claro"
            >
              {todosMarcados ? 'Desmarcar todos' : 'Marcar todos'}
            </button>
          )}
        </div>
      </div>

      <div ref={lista} className="flex-1 overflow-y-auto px-3 pt-3 pb-4" onTouchMove={() => input.current?.blur()}>
        <ul className="space-y-2">
          {items.slice(0, visibles).map((p) => {
            const marcado = seleccion.has(p.id)
            return (
              <li key={p.id}>
                <button
                  onClick={() => alternar(p.id)}
                  aria-pressed={marcado}
                  className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left ring-2 ${
                    marcado ? 'bg-red-50 ring-red-600' : 'bg-white ring-stone-200'
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 ${
                      marcado ? 'border-red-600 bg-red-600 text-white' : 'border-stone-300 bg-white'
                    }`}
                  >
                    {marcado && <IconoCheck className="h-5 w-5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-[1.05rem] leading-snug font-semibold">{p.nombre}</span>
                    {p.codigo && <span className="block truncate text-sm text-stone-500">Cód. {p.codigo}</span>}
                  </span>
                  <span className="num shrink-0 text-base font-bold text-stone-600">{formatearPrecio(p.precio, ajustes)}</span>
                </button>
              </li>
            )
          })}
        </ul>
        {visibles < items.length && <div ref={centinela} className="h-10" />}
      </div>

      {seleccion.size > 0 && (
        <div className="pb-seguro flex gap-3 border-t border-stone-200 bg-white px-4 pt-3 shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
          <button
            onClick={() => setSeleccion(new Set())}
            className="h-14 shrink-0 rounded-xl bg-stone-200 px-4 text-base font-semibold active:bg-stone-300"
          >
            Quitar marcas
          </button>
          <button
            onClick={() => setConfirmando(true)}
            className="flex h-14 flex-1 items-center justify-center gap-2 rounded-xl bg-red-700 text-lg font-bold text-white active:bg-red-800"
          >
            <IconoBasura className="h-6 w-6" />
            Eliminar ({formatearCantidad(seleccion.size)})
          </button>
        </div>
      )}

      {confirmando && (
        <ModalEliminar
          titulo={seleccion.size === 1 ? '¿Eliminar este producto?' : `¿Eliminar ${formatearCantidad(seleccion.size)} productos?`}
          onCancelar={() => setConfirmando(false)}
          onConfirmar={async () => {
            await onEliminar([...seleccion])
            setSeleccion(new Set())
            setConfirmando(false)
          }}
        >
          <ul className="max-h-40 space-y-1 overflow-y-auto rounded-xl bg-stone-100 p-3 text-base">
            {marcados.slice(0, 8).map((p) => (
              <li key={p.id} className="truncate">
                • {p.nombre}
              </li>
            ))}
            {marcados.length > 8 && (
              <li className="text-stone-500">…y {formatearCantidad(marcados.length - 8)} más</li>
            )}
          </ul>
        </ModalEliminar>
      )}
    </div>
  )
}
