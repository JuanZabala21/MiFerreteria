import { useState } from 'react'
import { useAtras } from '../lib/atras'
import { copiar } from '../lib/imagen'
import { QR_BINANCE_INCLUIDO, QR_PAGO_MOVIL_INCLUIDO, type Ajustes } from '../lib/types'
import { IconoAtras, IconoCheck, IconoCopiar } from './Iconos'

type Pestana = 'pagoMovil' | 'binance'

interface Props {
  ajustes: Ajustes
  onCerrar: () => void
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  const [copiado, setCopiado] = useState(false)
  if (!valor.trim()) return null
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold tracking-wide text-stone-500 uppercase">{etiqueta}</div>
        <div className={`font-bold break-words select-text ${valor.length > 18 ? 'text-lg' : 'text-xl'}`}>
          {/* un correo largo se corta antes de la @, no a mitad de palabra */}
          {valor.includes('@') ? (
            <>
              {valor.slice(0, valor.indexOf('@'))}
              <wbr />
              {valor.slice(valor.indexOf('@'))}
            </>
          ) : (
            valor
          )}
        </div>
      </div>
      <button
        onClick={async () => {
          if (await copiar(valor)) {
            setCopiado(true)
            setTimeout(() => setCopiado(false), 1800)
          }
        }}
        aria-label={`${etiqueta}`}
        className={`flex h-12 shrink-0 items-center gap-1.5 rounded-xl px-3 text-base font-semibold ${
          copiado ? 'bg-marca-claro text-marca' : 'bg-stone-100 text-stone-700 active:bg-stone-200'
        }`}
      >
        {copiado ? <IconoCheck className="h-5 w-5" /> : <IconoCopiar className="h-5 w-5" />}
        {copiado ? '' : ''}
      </button>
    </div>
  )
}

function Qr({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="mx-auto w-full max-w-[19rem] rounded-2xl bg-white p-3 ring-1 ring-stone-200">
      <img src={src} alt={alt} className="aspect-square w-full object-contain" draggable={false} />
    </div>
  )
}

export function Pagos({ ajustes, onCerrar }: Props) {
  const [pestana, setPestana] = useState<Pestana>('pagoMovil')
  useAtras(true, onCerrar)

  const pm = ajustes.pagoMovil
  const bn = ajustes.binance

  const tab = (id: Pestana, texto: string) => (
    <button
      onClick={() => setPestana(id)}
      aria-pressed={pestana === id}
      className={`h-12 rounded-xl text-lg font-bold ${pestana === id ? 'bg-white text-marca shadow' : 'text-white/85 active:bg-white/10'}`}
    >
      {texto}
    </button>
  )

  return (
    <div className="animar-subir fixed inset-0 z-20 flex flex-col bg-papel">
      <div className="pt-seguro bg-marca px-2 pb-3">
        <button
          onClick={onCerrar}
          className="flex h-14 items-center gap-1 rounded-xl pr-4 pl-1 text-lg font-semibold text-white active:bg-white/10"
        >
          <IconoAtras className="h-8 w-8" /> Formas de pago
        </button>
        <div className="mx-2 mt-1 grid grid-cols-2 gap-1 rounded-2xl bg-black/20 p-1">
          {tab('pagoMovil', 'Pago Móvil')}
          {tab('binance', 'Binance')}
        </div>
      </div>

      <div className="pb-seguro flex-1 overflow-y-auto px-4 pt-5">
        {pestana === 'pagoMovil' ? (
          <>
            <Qr src={pm.qr ?? QR_PAGO_MOVIL_INCLUIDO} alt="QR de Pago Móvil" />
            <div className="mt-5 divide-y divide-stone-200 rounded-2xl bg-white px-4 ring-1 ring-stone-200">
              <Dato etiqueta="Banco" valor={pm.banco} />
              <Dato etiqueta="Teléfono" valor={pm.telefono} />
              <Dato etiqueta="Cédula / RIF" valor={pm.cedula} />
              <Dato etiqueta="Titular" valor={pm.titular} />
            </div>
          </>
        ) : (
          <>
            <Qr src={bn.qr ?? QR_BINANCE_INCLUIDO} alt="QR de Binance" />
            <p className="mt-2 text-center text-base text-stone-500">Escanee con la app de Binance para pagar</p>
            <div className="mt-4 divide-y divide-stone-200 rounded-2xl bg-white px-4 ring-1 ring-stone-200">
              <Dato etiqueta="Alias" valor={bn.alias} />
              <Dato etiqueta="Correo" valor={bn.correo} />
              <Dato etiqueta="Binance ID" valor={bn.id} />
            </div>
          </>
        )}
        <div className="h-6" />
      </div>
    </div>
  )
}
