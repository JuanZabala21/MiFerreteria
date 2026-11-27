import { useState } from 'react'
import {
  describirFecha,
  diasDesde,
  enBolivares,
  formatearMonto,
  formatearPrecio,
  nombreTasa,
  parsearTasa,
  tasaElegida,
} from '../lib/format'
import type { Ajustes } from '../lib/types'
import { IconoCheck } from './Iconos'

interface Props {
  ajustes: Ajustes
  onGuardar: (a: Ajustes) => void
}

export function TasasBCV({ ajustes, onGuardar }: Props) {
  const comoTexto = (n: number | null) => (n === null ? '' : String(n).replace('.', ajustes.miles === 'punto' ? ',' : '.'))
  const [usd, setUsd] = useState(() => comoTexto(ajustes.tasaUSD))
  const [eur, setEur] = useState(() => comoTexto(ajustes.tasaEUR))
  const [guardado, setGuardado] = useState(false)

  const vUsd = usd.trim() ? parsearTasa(usd) : null
  const vEur = eur.trim() ? parsearTasa(eur) : null
  const malUsd = usd.trim() !== '' && vUsd === null
  const malEur = eur.trim() !== '' && vEur === null
  const valido = !malUsd && !malEur

  function guardar() {
    if (!valido) return
    const hayTasa = vUsd !== null || vEur !== null
    onGuardar({ ...ajustes, tasaUSD: vUsd, tasaEUR: vEur, tasaFecha: hayTasa ? new Date().toISOString() : null })
    setGuardado(true)
    ;(document.activeElement as HTMLElement | null)?.blur()
  }

  // la elección de tasa se guarda al instante (no hace falta tocar "Guardar tasas")
  const elegir = (t: Ajustes['tasaUsar']) => onGuardar({ ...ajustes, tasaUsar: t })

  // ejemplo con lo que está escrito ahora (aunque no se haya guardado)
  const vista: Ajustes = { ...ajustes, tasaUSD: vUsd, tasaEUR: vEur }
  const bs = enBolivares(10, vista)
  const faltaElegida = tasaElegida(vista) === null
  const vieja = ajustes.tasaFecha !== null && diasDesde(ajustes.tasaFecha) > 0

  const campo = (id: string, etiqueta: string, por: string, valor: string, setValor: (v: string) => void, malo: boolean) => (
    <label className="block" htmlFor={id}>
      <span className="text-base font-semibold text-stone-700">{etiqueta}</span>
      <div className="relative mt-1">
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-xl font-semibold text-stone-400">Bs</span>
        <input
          id={id}
          value={valor}
          onChange={(e) => {
            setValor(e.target.value)
            setGuardado(false)
          }}
          onKeyDown={(e) => e.key === 'Enter' && guardar()}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          className={`num h-14 w-full rounded-xl border-2 pr-24 pl-14 text-2xl font-bold outline-none placeholder:font-normal placeholder:text-stone-300 ${
            malo ? 'border-red-500' : 'border-stone-300 focus:border-marca'
          }`}
        />
        <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-base text-stone-500">por 1 {por}</span>
      </div>
      {malo && <span className="mt-1 block text-sm text-red-700">Escriba solo números, por ejemplo 245,67</span>}
    </label>
  )

  const opcion = (t: Ajustes['tasaUsar'], texto: string) => {
    const activo = ajustes.tasaUsar === t
    return (
      <button
        onClick={() => elegir(t)}
        aria-pressed={activo}
        className={`flex h-14 items-center justify-center gap-2 rounded-xl text-lg font-semibold ring-2 ${
          activo ? 'bg-marca text-white ring-marca' : 'bg-white text-stone-700 ring-stone-300'
        }`}
      >
        {activo && <IconoCheck className="h-5 w-5" />}
        {texto}
      </button>
    )
  }

  return (
    <div className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
      {campo('tasa-usd', 'Dólar BCV', '$', usd, setUsd, malUsd)}
      {campo('tasa-eur', 'Euro BCV', '€', eur, setEur, malEur)}

      <button
        onClick={guardar}
        disabled={!valido}
        className={`flex h-14 w-full items-center justify-center gap-2 rounded-xl text-lg font-bold ${
          guardado ? 'bg-marca-claro text-marca' : 'bg-marca text-white active:bg-marca-oscuro'
        } disabled:opacity-40`}
      >
        {guardado ? (
          <>
            <IconoCheck className="h-6 w-6" /> Tasas guardadas
          </>
        ) : (
          'Guardar tasas'
        )}
      </button>

      {ajustes.tasaFecha && (
        <p className={`text-center text-base ${vieja ? 'font-semibold text-aviso' : 'text-stone-500'}`}>
          Última actualización: {describirFecha(ajustes.tasaFecha)}
          {vieja && ' — recuerde actualizarla'}
        </p>
      )}

      <div className="border-t border-stone-200 pt-4">
        <span className="text-base font-semibold text-stone-700">Calcular bolívares con</span>
        <div className="mt-1 grid grid-cols-2 gap-3">
          {opcion('USD', 'Tasa $')}
          {opcion('EUR', 'Tasa €')}
        </div>
        <p className="mt-2 text-sm text-stone-500">El precio en $ se multiplica directo por la tasa elegida.</p>
      </div>

      <div className="rounded-xl bg-stone-100 p-3 text-base">
        {faltaElegida ? (
          <span className="text-aviso">
            Falta la tasa del <b>{ajustes.tasaUsar === 'EUR' ? 'euro' : 'dólar'}</b> para calcular los bolívares.
          </span>
        ) : (
          <>
            Un producto de <b className="num">{formatearPrecio(10, ajustes)}</b> se verá como:
            <div className="num mt-1 text-lg font-bold text-precio">{bs !== null && formatearMonto(bs, 'Bs', ajustes)}</div>
            <div className="text-sm text-stone-500">usando la tasa {nombreTasa(ajustes)}</div>
          </>
        )}
      </div>

      <p className="text-sm text-stone-500">
        Si una tasa no cambió, toque <b>Guardar tasas</b> igual para marcarla como de hoy.
      </p>
    </div>
  )
}
