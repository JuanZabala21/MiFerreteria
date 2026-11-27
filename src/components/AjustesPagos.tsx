import { useRef, useState } from 'react'
import { imagenADataURL } from '../lib/imagen'
import {
  QR_BINANCE_INCLUIDO,
  QR_PAGO_MOVIL_INCLUIDO,
  type Ajustes,
  type DatosBinance,
  type DatosPagoMovil,
} from '../lib/types'
import { IconoCheck, IconoImagen } from './Iconos'

interface Props {
  ajustes: Ajustes
  onGuardar: (a: Ajustes) => void
}

const entrada =
  'mt-1 h-13 w-full rounded-xl border-2 border-stone-300 px-3 text-lg outline-none focus:border-marca'

function SelectorQr({
  valor,
  porDefecto,
  onCambiar,
}: {
  valor: string | null
  porDefecto?: string
  onCambiar: (v: string | null) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [error, setError] = useState('')
  const mostrar = valor ?? porDefecto ?? null

  async function elegir(f: File | undefined) {
    if (!f) return
    setLeyendo(true)
    setError('')
    try {
      onCambiar(await imagenADataURL(f))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo leer la imagen')
    } finally {
      setLeyendo(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div>
      <span className="text-base font-semibold text-stone-700">Imagen del QR</span>
      <div className="mt-1 flex items-center gap-3">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-stone-100 ring-1 ring-stone-200">
          {mostrar ? (
            <img src={mostrar} alt="QR" className="h-full w-full object-contain" />
          ) : (
            <IconoImagen className="h-9 w-9 text-stone-300" />
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <button
            onClick={() => input.current?.click()}
            disabled={leyendo}
            className="h-12 rounded-xl bg-stone-200 text-base font-semibold active:bg-stone-300 disabled:opacity-50"
          >
            {leyendo ? 'Leyendo…' : mostrar ? 'Cambiar imagen' : 'Elegir imagen'}
          </button>
          {valor && (
            <button
              onClick={() => onCambiar(null)}
              className="h-10 rounded-xl text-base font-semibold text-red-700 active:bg-red-50"
            >
              {porDefecto ? 'Volver al QR original' : 'Quitar imagen'}
            </button>
          )}
        </div>
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => elegir(e.target.files?.[0])} />
      {error && <div className="mt-2 text-sm text-red-700">{error}</div>}
    </div>
  )
}

export function AjustesPagos({ ajustes, onGuardar }: Props) {
  const [pm, setPm] = useState<DatosPagoMovil>(ajustes.pagoMovil)
  const [bn, setBn] = useState<DatosBinance>(ajustes.binance)
  const [guardado, setGuardado] = useState(false)

  const cambiarPm = (c: Partial<DatosPagoMovil>) => {
    setPm({ ...pm, ...c })
    setGuardado(false)
  }
  const cambiarBn = (c: Partial<DatosBinance>) => {
    setBn({ ...bn, ...c })
    setGuardado(false)
  }

  const recortar = <T extends object>(o: T): T =>
    Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' && k !== 'qr' ? v.trim() : v])) as T

  function guardar() {
    onGuardar({ ...ajustes, pagoMovil: recortar(pm), binance: recortar(bn) })
    setGuardado(true)
    ;(document.activeElement as HTMLElement | null)?.blur()
  }

  const campo = (etiqueta: string, valor: string, cambiar: (v: string) => void, extra: Record<string, string> = {}) => (
    <label className="block">
      <span className="text-base font-semibold text-stone-700">{etiqueta}</span>
      <input value={valor} onChange={(e) => cambiar(e.target.value)} autoComplete="off" className={entrada} {...extra} />
    </label>
  )

  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
        <div className="text-lg font-bold">Pago Móvil</div>
        <SelectorQr valor={pm.qr} porDefecto={QR_PAGO_MOVIL_INCLUIDO} onCambiar={(qr) => cambiarPm({ qr })} />
        {campo('Banco', pm.banco, (banco) => cambiarPm({ banco }), { placeholder: 'Ej.: 0102 Banco de Venezuela' })}
        {campo('Teléfono', pm.telefono, (telefono) => cambiarPm({ telefono }), { inputMode: 'tel', placeholder: '0414-1234567' })}
        {campo('Cédula o RIF', pm.cedula, (cedula) => cambiarPm({ cedula }), { placeholder: 'V-12345678' })}
        {campo('Titular (opcional)', pm.titular, (titular) => cambiarPm({ titular }))}
      </div>

      <div className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
        <div className="text-lg font-bold">Binance</div>
        <SelectorQr valor={bn.qr} porDefecto={QR_BINANCE_INCLUIDO} onCambiar={(qr) => cambiarBn({ qr })} />
        {campo('Alias', bn.alias, (alias) => cambiarBn({ alias }))}
        {campo('Correo', bn.correo, (correo) => cambiarBn({ correo }), { inputMode: 'email', autoCapitalize: 'none' })}
        {campo('Binance ID', bn.id, (id) => cambiarBn({ id }), { inputMode: 'numeric' })}
      </div>

      <button
        onClick={guardar}
        className={`flex h-14 w-full items-center justify-center gap-2 rounded-xl text-lg font-bold ${
          guardado ? 'bg-marca-claro text-marca' : 'bg-marca text-white active:bg-marca-oscuro'
        }`}
      >
        {guardado ? (
          <>
            <IconoCheck className="h-6 w-6" /> Datos guardados
          </>
        ) : (
          'Guardar datos de pago'
        )}
      </button>
    </div>
  )
}
