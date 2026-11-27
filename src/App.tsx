import { useEffect, useMemo, useRef, useState } from 'react'
import { Capacitor, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { almacen } from './lib/db'
import { manejarAtras } from './lib/atras'
import { crearIndice } from './lib/search'
import { AJUSTES_INICIALES, type Ajustes, type NuevoProducto, type Producto } from './lib/types'
import { Buscador } from './components/Buscador'
import { Detalle } from './components/Detalle'
import { AjustesPantalla } from './components/AjustesPantalla'
import { FormProducto } from './components/FormProducto'
import { Pagos } from './components/Pagos'
import { IconoExcel } from './components/Iconos'

type Pantalla = 'inicio' | 'ajustes'

export default function App() {
  const [productos, setProductos] = useState<Producto[] | null>(null)
  const [ajustes, setAjustes] = useState<Ajustes>(AJUSTES_INICIALES)
  const [pantalla, setPantalla] = useState<Pantalla>('inicio')
  const [seleccionado, setSeleccionado] = useState<Producto | null>(null)
  const [consulta, setConsulta] = useState('')
  const [errorCarga, setErrorCarga] = useState('')
  const [agregando, setAgregando] = useState(false)
  const [pagosAbierto, setPagosAbierto] = useState(false)
  const [seccionAjustes, setSeccionAjustes] = useState<'pagos' | undefined>(undefined)
  useEffect(() => {
    if (pantalla === 'inicio') setSeccionAjustes(undefined) // al salir de Ajustes por cualquier vía
  }, [pantalla])

  const indice = useMemo(() => crearIndice(productos ?? []), [productos])

  // columnas extra del Excel (Marca, Unidad…) más usadas, para ofrecerlas al crear un producto
  const camposExtra = useMemo(() => {
    const cuenta = new Map<string, number>()
    for (const p of productos ?? []) for (const k of Object.keys(p.extra)) cuenta.set(k, (cuenta.get(k) ?? 0) + 1)
    return [...cuenta.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k)
  }, [productos])

  useEffect(() => {
    Promise.all([almacen.cargarProductos(), almacen.cargarAjustes()])
      .then(([p, a]) => {
        setProductos(p)
        setAjustes(a)
      })
      .catch((e) => {
        setErrorCarga(String(e?.message ?? e))
        setProductos([])
      })
  }, [])

  useEffect(() => {
    document.documentElement.style.fontSize = `${ajustes.letra}px`
  }, [ajustes.letra])

  // Barras del sistema: arriba siempre verde → íconos blancos. Abajo depende del fondo.
  const fondoVerdeAbajo = productos === null || (productos.length === 0 && pantalla === 'inicio' && !agregando)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    SystemBars.setStyle({ style: SystemBarsStyle.Dark, bar: SystemBarType.StatusBar }).catch(() => undefined)
    SystemBars.setStyle({
      style: fondoVerdeAbajo ? SystemBarsStyle.Dark : SystemBarsStyle.Light,
      bar: SystemBarType.NavigationBar,
    }).catch(() => undefined)
  }, [fondoVerdeAbajo])

  // Botón "atrás" de Android: cierra lo que esté abierto antes de salir
  const estado = useRef({ seleccionado, pantalla, consulta })
  estado.current = { seleccionado, pantalla, consulta }
  useEffect(() => {
    const h = CapApp.addListener('backButton', () => {
      const s = estado.current
      if (manejarAtras()) return // una subpantalla o ventana abierta lo atendió
      if (s.seleccionado) setSeleccionado(null)
      else if (s.pantalla !== 'inicio') setPantalla('inicio')
      else if (s.consulta) setConsulta('')
      else CapApp.minimizeApp()
    })
    return () => {
      h.then((l) => l.remove())
    }
  }, [])

  function cambiarAjustes(a: Ajustes) {
    setAjustes(a)
    almacen.guardarAjustes(a)
  }

  async function importar(nuevos: NuevoProducto[]) {
    await almacen.reemplazarProductos(nuevos)
    setProductos(await almacen.cargarProductos())
    setConsulta('')
    setPantalla('inicio')
  }

  async function eliminar(ids: number[]) {
    await almacen.eliminarProductos(ids)
    const borrar = new Set(ids)
    setProductos((lista) => (lista ?? []).filter((x) => !borrar.has(x.id)))
    setSeleccionado((p) => (p && borrar.has(p.id) ? null : p))
  }

  async function borrarTodo() {
    await almacen.borrarTodo()
    setProductos([])
    setSeleccionado(null)
    setConsulta('')
    setPantalla('inicio')
  }

  async function crearProducto(p: NuevoProducto, otro: boolean) {
    const nuevo = await almacen.agregarProducto(p)
    setProductos((lista) => [...(lista ?? []), nuevo])
    if (!otro) {
      setAgregando(false)
      setSeleccionado(nuevo) // abrirlo para confirmar que quedó guardado
    }
  }

  async function guardarProducto(p: Producto) {
    await almacen.actualizarProducto(p)
    setProductos((lista) => (lista ?? []).map((x) => (x.id === p.id ? p : x)))
    setSeleccionado(p)
  }

  if (productos === null) {
    // mismo verde que la pantalla de arranque de Android, para que no haya parpadeo
    return (
      <div className="flex h-full items-center justify-center bg-marca px-12">
        <img src="./logo-lima.svg" alt="Ferretería Isaferca" className="w-full max-w-64 opacity-90" draggable={false} />
      </div>
    )
  }

  if (pantalla === 'ajustes') {
    return (
      <AjustesPantalla
        ajustes={ajustes}
        total={productos.length}
        indice={indice}
        onCambiarAjustes={cambiarAjustes}
        onImportar={importar}
        onEliminar={eliminar}
        onBorrarTodo={borrarTodo}
        seccion={seccionAjustes}
        onVolver={() => {
          setPantalla('inicio')
          setSeccionAjustes(undefined)
        }}
      />
    )
  }

  const formulario = agregando && (
    <FormProducto
      ajustes={ajustes}
      productos={productos}
      camposExtra={camposExtra}
      onGuardar={crearProducto}
      onCerrar={() => setAgregando(false)}
    />
  )

  if (productos.length === 0) {
    return (
      <>
      <div className="pt-seguro pb-seguro flex h-full flex-col bg-marca px-8 text-center text-white">
        <div className="flex flex-1 flex-col items-center justify-center">
          <h1 className="w-full">
            <img src="./logo-lima.svg" alt="Ferretería Isaferca" className="mx-auto w-full max-w-80" draggable={false} />
          </h1>
          <div className="mt-8 h-px w-16 bg-white/30" />
          <p className="mt-6 text-sm font-semibold tracking-[0.3em] text-marca-suave uppercase">Inventario y precios</p>
        </div>
        <div className="pb-6">
          <p className="text-lg text-white/80">Todavía no hay productos. Cargue el inventario desde un archivo de Excel.</p>
          {errorCarga && <p className="mt-4 rounded-xl bg-white/10 p-3 text-white ring-1 ring-white/25">{errorCarga}</p>}
          <button
            onClick={() => setPantalla('ajustes')}
            className="mt-6 flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-white text-xl font-bold text-marca shadow-xl shadow-black/25 active:bg-marca-claro"
          >
            <IconoExcel className="h-7 w-7" /> Cargar inventario
          </button>
          <button
            onClick={() => setAgregando(true)}
            className="mt-3 h-12 w-full rounded-xl text-lg font-semibold text-white/85 underline decoration-white/40 underline-offset-4 active:bg-white/10"
          >
            o agregar un producto a mano
          </button>
        </div>
      </div>
      {formulario}
      </>
    )
  }

  return (
    <>
      <Buscador
        indice={indice}
        total={productos.length}
        ajustes={ajustes}
        consulta={consulta}
        setConsulta={setConsulta}
        onElegir={setSeleccionado}
        onAjustes={() => setPantalla('ajustes')}
        onAgregar={() => setAgregando(true)}
        onPagos={() => setPagosAbierto(true)}
      />
      {formulario}
      {pagosAbierto && (
        <Pagos
          ajustes={ajustes}
          onCerrar={() => setPagosAbierto(false)}
        />
      )}
      {seleccionado && (
        <Detalle
          producto={seleccionado}
          ajustes={ajustes}
          onCerrar={() => setSeleccionado(null)}
          onGuardar={guardarProducto}
          onEliminar={(p) => eliminar([p.id])}
        />
      )}
    </>
  )
}
