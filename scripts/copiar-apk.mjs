// Copia el APK generado a la raíz del proyecto con un nombre fácil de encontrar.
import { copyFileSync, existsSync } from 'node:fs'

const origen = 'android/app/build/outputs/apk/release/app-release.apk'
const destino = 'Isaferca.apk'
if (!existsSync(origen)) {
  console.error('No se encontró el APK en', origen)
  process.exit(1)
}
copyFileSync(origen, destino)
console.log(`\n✔ APK listo: ${destino}\n`)
