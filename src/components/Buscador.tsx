import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { buscar, type Indice } from '../lib/search'
import { enBolivares, formatearCantidad, formatearMonto, formatearPrecio } from '../lib/format'
import type { Ajustes, Producto } from '../lib/types'
import { IconoAjustes, IconoBilletera, IconoBuscar, IconoCerrar, IconoMas } from './Iconos'

const POR_PAGINA = 50

interface Props {
  indice: Indice
  total: number
  ajustes: Ajustes
  consulta: string
  setConsulta: (q: string) => void
  onElegir: (p: Producto) => void
  onAjustes: () => void
  onAgregar: () => void
  onPagos: () => void
}

export function Buscador({ indice, total, ajustes, consulta, setConsulta, onElegir, onAjustes, onAgregar, onPagos }: Props) {
  // useDeferredValue: el teclado nunca se traba, la lista se actualiza justo después
  const consultaDiferida = useDeferredValue(consulta)
  const resultado = useMemo(() => buscar(indice, consultaDiferida), [indice, consultaDiferida])
  const [visibles, setVisibles] = useState(POR_PAGINA)
  const lista = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const centinela = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setVisibles(POR_PAGINA)
    lista.current?.scrollTo({ top: 0 })
  }, [resultado])

  // carga más resultados al llegar al final de la lista
  useEffect(() => {
    const el = centinela.current
    if (!el) return
    const obs = new IntersectionObserver(
      (e) => e[0].isIntersecting && setVisibles((v) => v + POR_PAGINA),
      { root: lista.current, rootMargin: '600px' },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [resultado])

  const hayConsulta = consulta.trim() !== ''
  const n = resultado.items.length

  return (
    <div className="flex h-full flex-col">
      <header className="pt-seguro bg-marca px-4 pb-4 shadow-lg">
        <div className="mb-3 flex items-center justify-between">
          <h1>
            <img src="./logo-lima.svg" alt="Ferretería Isaferca" className="h-12 w-auto" draggable={false} />
          </h1>
          <div className="-mr-2 flex items-center gap-1">
            <button
              onClick={onPagos}
              className="flex h-12 items-center gap-1.5 rounded-full bg-white/10 pr-4 pl-3 text-base font-semibold text-white ring-1 ring-white/25 active:bg-white/20"
            >
              <IconoBilletera className="h-6 w-6" /> Pagos
            </button>
            <button
              onClick={onAjustes}
              className="flex h-12 w-12 items-center justify-center rounded-full text-white/85 active:bg-white/15"
              aria-label="Ajustes"
            >
              <IconoAjustes className="h-7 w-7" />
            </button>
          </div>
        </div>

        <div className="relative">
          <IconoBuscar className="pointer-events-none absolute top-1/2 left-4 h-7 w-7 -translate-y-1/2 text-stone-500" />
          <input
            ref={input}
            value={consulta}
            onChange={(e) => setConsulta(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && input.current?.blur()}
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Buscar producto…"
            className="h-16 w-full rounded-2xl bg-white pr-16 pl-14 text-[1.35rem] font-medium text-tinta outline-none placeholder:font-normal placeholder:text-stone-400 focus:ring-4 focus:ring-marca-suave/80 [&::-webkit-search-cancel-button]:hidden"
          />
          {hayConsulta && (
            <button
              onClick={() => {
                setConsulta('')
                input.current?.focus()
              }}
              className="absolute top-1/2 right-2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-xl bg-stone-200 text-stone-700 active:bg-stone-300"
              aria-label="Borrar búsqueda"
            >
              <IconoCerrar className="h-6 w-6" />
            </button>
          )}
        </div>
      </header>

      <div className="flex items-baseline justify-between px-5 pt-3 pb-2 text-base text-stone-600">
        {hayConsulta ? (
          <span>
            {n === 0 ? (
              'No se encontró nada'
            ) : (
              <>
                <b className="text-tinta">{formatearCantidad(n)}</b> {n === 1 ? 'resultado' : 'resultados'}
              </>
            )}
          </span>
        ) : (
          <span>
            <b className="text-tinta">{formatearCantidad(total)}</b> productos
          </span>
        )}
        {resultado.aproximado && n > 0 && <span className="text-sm text-aviso">parecidos a lo escrito</span>}
      </div>

      <div
        ref={lista}
        className="flex-1 overflow-y-auto px-3 pb-28"
        onTouchMove={() => input.current?.blur()}
      >
        {hayConsulta && n === 0 && (
          <div className="mx-2 mt-6 rounded-2xl border-2 border-dashed border-stone-300 p-6 text-center text-lg text-stone-600">
            Pruebe escribiendo <b>menos palabras</b>
            <br />o solo una parte del nombre.
            <div className="mt-2 text-base text-stone-500">Ej.: "torn" en vez de "tornillo"</div>
          </div>
        )}

        <ul className="space-y-2">
          {resultado.items.slice(0, visibles).map((p) => (
            <li key={p.id}>
              <button
                onClick={() => onElegir(p)}
                className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3.5 text-left shadow-sm ring-1 ring-stone-200 active:bg-marca-claro active:ring-marca"
              >
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 text-[1.15rem] leading-snug font-semibold">{p.nombre}</div>
                  {p.codigo && <div className="mt-0.5 truncate text-sm text-stone-500">Cód. {p.codigo}</div>}
                </div>
                <div className="num shrink-0 text-right">
                  <div
                    className={
                      p.precio === null ? 'text-base font-medium text-stone-400' : 'text-[1.3rem] font-extrabold text-precio'
                    }
                  >
                    {formatearPrecio(p.precio, ajustes)}
                  </div>
                  {enBolivares(p.precio, ajustes) !== null && (
                    <div className="mt-0.5 text-[0.95rem] font-semibold text-stone-500">
                      {formatearMonto(enBolivares(p.precio, ajustes)!, 'Bs', ajustes)}
                    </div>
                  )}
                </div>
              </button>
            </li>
          ))}
        </ul>
        {visibles < n && <div ref={centinela} className="h-10" />}
      </div>

      <button
        onClick={onAgregar}
        aria-label="Agregar producto"
        className="fixed right-5 z-10 flex h-[4.25rem] w-[4.25rem] items-center justify-center rounded-full bg-marca text-white shadow-xl shadow-black/30 ring-4 ring-white active:scale-95 active:bg-marca-oscuro"
        style={{ bottom: 'calc(var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)) + 1.25rem)' }}
      >
        <IconoMas className="h-9 w-9" />
      </button>
    </div>
  )
}
