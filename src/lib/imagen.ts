/**
 * Convierte una imagen elegida (foto o captura del QR) en un data URL liviano
 * para guardarlo en la base de datos. Reduce a máx. `lado` px y pone fondo
 * blanco (los PNG con transparencia se verían negros en algunos visores).
 */
export async function imagenADataURL(archivo: File, lado = 900): Promise<string> {
  const url = URL.createObjectURL(archivo)
  try {
    const img = await new Promise<HTMLImageElement>((ok, mal) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => mal(new Error('No se pudo abrir la imagen'))
      i.src = url
    })
    const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight))
    const w = Math.round(img.naturalWidth * escala)
    const h = Math.round(img.naturalHeight * escala)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(img, 0, 0, w, h)
    // PNG mantiene los bordes del QR nítidos; si sale muy pesado (foto), JPEG de alta calidad
    const png = canvas.toDataURL('image/png')
    return png.length < 700_000 ? png : canvas.toDataURL('image/jpeg', 0.92)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Copia texto al portapapeles (con alternativa para WebViews antiguos). */
export async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    const t = document.createElement('textarea')
    t.value = texto
    t.style.position = 'fixed'
    t.style.opacity = '0'
    document.body.appendChild(t)
    t.select()
    const ok = document.execCommand('copy')
    t.remove()
    return ok
  }
}
