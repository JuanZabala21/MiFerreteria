import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.miferreteria.inventario',
  appName: 'Isaferca',
  webDir: 'dist',
  android: { allowMixedContent: false },
  plugins: {
    // íconos blancos en la barra de estado desde el arranque (la app es verde arriba)
    SystemBars: {
      style: 'DARK',
    },
    CapacitorSQLite: {
      androidIsEncryption: false,
    },
  },
}

export default config
