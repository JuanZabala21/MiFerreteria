import { useEffect, useRef } from 'react'

/**
 * Pila de manejadores del botón "atrás" de Android.
 * Las pantallas o ventanas abiertas registran qué hacer al presionar "atrás";
 * se atiende primero la última que se abrió (p. ej. el recuadro de confirmación).
 */
const pila: (() => void)[] = []

/** Devuelve true si alguna pantalla atendió el "atrás". */
export function manejarAtras(): boolean {
  const fn = pila[pila.length - 1]
  if (!fn) return false
  fn()
  return true
}

export function useAtras(activo: boolean, fn: () => void) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (!activo) return
    const h = () => ref.current()
    pila.push(h)
    return () => {
      const i = pila.lastIndexOf(h)
      if (i >= 0) pila.splice(i, 1)
    }
  }, [activo])
}
