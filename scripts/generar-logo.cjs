// Genera, a partir de assets/marca/logo-lima.svg y icono-isaferca.svg:
//  - public/logo-lima.svg y public/logo.png: logotipo lima para la app
//  - assets/icon-*.png y assets/splash.png: fuentes de recursos Android
const sharp = require('sharp')
const { copyFileSync, readFileSync } = require('node:fs')

const VERDE = '#002A16'

function iconoDesdeSvg(svg) {
  return sharp(Buffer.from(svg)).resize({ height: 680 }).png()
}

async function main() {
  const svg = readFileSync('assets/marca/logo-lima.svg', 'utf8')
  copyFileSync('assets/marca/logo-lima.svg', 'public/logo-lima.svg')
  const logo = sharp(Buffer.from(svg)).resize({ width: 1512 }).png()
  await logo.clone().toFile('public/logo.png')

  const iconoSvg = readFileSync('assets/marca/icono-isaferca.svg', 'utf8')
  const marcaIcono = await iconoDesdeSvg(iconoSvg)
  const conIcono = async (fondo) => {
    const imagen = await marcaIcono.clone().toBuffer()
    return sharp({ create: { width: 1024, height: 1024, channels: 4, background: fondo } })
      .composite([{ input: imagen, gravity: 'center' }])
      .png()
  }
  // Ícono independiente centrado dentro de la zona segura del ícono adaptable
  await (await conIcono({ r: 0, g: 0, b: 0, alpha: 0 })).toFile('assets/icon-foreground.png')
  await sharp({ create: { width: 1024, height: 1024, channels: 3, background: VERDE } }).png().toFile('assets/icon-background.png')
  await (await conIcono(VERDE)).toFile('assets/icon-only.png')
  const logoSplash = await logo.clone().resize({ width: 1500 }).toBuffer()
  await sharp({ create: { width: 2732, height: 2732, channels: 3, background: VERDE } })
    .composite([{ input: logoSplash, gravity: 'center' }])
    .png()
    .toFile('assets/splash.png')
  console.log('Logo e íconos generados')
}

main()
