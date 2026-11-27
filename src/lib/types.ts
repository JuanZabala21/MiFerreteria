export interface Producto {
  id: number
  codigo: string
  nombre: string
  precio: number | null
  /** Otras columnas del Excel (marca, unidad, categoría...), tal cual vinieron */
  extra: Record<string, string>
}

export type NuevoProducto = Omit<Producto, 'id'>

export interface DatosPagoMovil {
  banco: string
  telefono: string
  cedula: string
  titular: string
  /** imagen del QR como data URL (null = sin QR) */
  qr: string | null
}

export interface DatosBinance {
  alias: string
  correo: string
  id: string
  /** imagen del QR como data URL (null = el QR incluido en la app) */
  qr: string | null
}

/** QR de Binance que viene incluido en la app */
export const QR_BINANCE_INCLUIDO = './binance-qr.png'

/** QR de Pago Móvil que viene incluido en la app */
export const QR_PAGO_MOVIL_INCLUIDO = './pago-movil-qr.jpg'

export interface Ajustes {
  moneda: string
  /** 'auto' muestra decimales solo si el precio los tiene */
  decimales: 'auto' | '0' | '2'
  /** 'punto' → 1.234,50   'coma' → 1,234.50 */
  miles: 'punto' | 'coma'
  /** tamaño base de la letra en px */
  letra: 16 | 18 | 21
  /** Tasa BCV: bolívares por 1 dólar (null = no configurada) */
  tasaUSD: number | null
  /** Tasa BCV: bolívares por 1 euro (null = no configurada) */
  tasaEUR: number | null
  /** Cuándo se guardaron las tasas por última vez (fecha ISO) */
  tasaFecha: string | null
  /** Con qué tasa se calculan los bolívares: el precio en $ se multiplica 1 a 1 por ella */
  tasaUsar: 'USD' | 'EUR'
  pagoMovil: DatosPagoMovil
  binance: DatosBinance
}

export const AJUSTES_INICIALES: Ajustes = {
  moneda: '$',
  decimales: 'auto',
  miles: 'punto',
  letra: 18,
  tasaUSD: null,
  tasaEUR: null,
  tasaFecha: null,
  tasaUsar: 'USD',
  pagoMovil: { banco: 'Banco Mercantil', telefono: '0424-4096131', cedula: 'V-23.411.755', titular: '', qr: null },
  binance: { alias: 'JuanZabala21', correo: 'juanpablozabala21@gmail.com', id: '57524917', qr: null },
}
