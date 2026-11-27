import { useState, type ReactNode } from 'react'
import { useAtras } from '../lib/atras'
import { IconoAlerta } from './Iconos'

const PALABRA = 'Eliminar'

interface Props {
  titulo: string
  children: ReactNode
  onCancelar: () => void
  onConfirmar: () => Promise<void>
}

/**
 * Confirmación con doble seguridad: hay que escribir "Eliminar" para que se
 * active el botón. No distingue mayúsculas (el teclado suele poner la primera
 * en mayúscula solo) ni espacios al inicio o al final.
 */
export function ModalEliminar({ titulo, children, onCancelar, onConfirmar }: Props) {
  const [texto, setTexto] = useState('')
  const [trabajando, setTrabajando] = useState(false)
  const [error, setError] = useState('')
  const correcto = texto.trim().toLowerCase() === PALABRA.toLowerCase()

  useAtras(true, () => !trabajando && onCancelar())

  async function confirmar() {
    if (!correcto || trabajando) return
    setTrabajando(true)
    setError('')
    try {
      await onConfirmar()
    } catch (e) {
      setError(`No se pudo eliminar: ${e instanceof Error ? e.message : String(e)}`)
      setTrabajando(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center bg-black/60 px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-eliminar"
    >
      <div className="animar-subir w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
            <IconoAlerta className="h-7 w-7" />
          </div>
          <h2 id="titulo-eliminar" className="text-2xl leading-tight font-bold">
            {titulo}
          </h2>
        </div>

        <div className="mt-4 text-lg text-stone-700">{children}</div>
        <p className="mt-2 text-base font-semibold text-red-700">Esto no se puede deshacer.</p>

        <label className="mt-5 block text-base text-stone-700" htmlFor="confirmar-eliminar">
          Para confirmar, escriba <b className="text-tinta">{PALABRA}</b>:
        </label>
        <input
          id="confirmar-eliminar"
          autoFocus
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && confirmar()}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Escriba aquí…"
          disabled={trabajando}
          className={`mt-2 h-14 w-full rounded-xl border-2 px-4 text-xl font-semibold outline-none placeholder:font-normal placeholder:text-stone-300 ${
            correcto ? 'border-red-600' : 'border-stone-300 focus:border-stone-500'
          }`}
        />

        {error && <div className="mt-3 rounded-xl bg-red-100 p-3 text-red-800">{error}</div>}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            onClick={onCancelar}
            disabled={trabajando}
            className="h-14 rounded-xl bg-stone-200 text-lg font-semibold active:bg-stone-300 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={confirmar}
            disabled={!correcto || trabajando}
            className="h-14 rounded-xl bg-red-700 text-lg font-bold text-white active:bg-red-800 disabled:bg-stone-300 disabled:text-stone-500"
          >
            {trabajando ? 'Eliminando…' : 'Aceptar'}
          </button>
        </div>
      </div>
    </div>
  )
}
