# Isaferca — inventario

App Android (APK) para consultar el inventario de la ferretería y sus precios. Funciona 100 % sin internet; todo queda guardado en el teléfono (SQLite).

**Stack:** React 19 + Tailwind 4 + Vite · Capacitor 8 · SQLite (`@capacitor-community/sqlite`) · SheetJS para leer el Excel.

## Instalar en el teléfono

1. Copiar `Isaferca.apk` al teléfono (cable USB, WhatsApp a uno mismo, Google Drive…).
2. Abrirlo desde el teléfono. Android pedirá permitir **"Instalar apps desconocidas"** para la app con la que se abrió (Archivos, Drive…). Aceptar.
3. Abrir **Isaferca** → **Cargar inventario** → elegir el Excel.
4. Revisar la vista previa (qué columna es el nombre, cuál el precio, cuál el código) → **Cargar**.

Para cargar un Excel nuevo más adelante: ícono de engranaje ⚙ → **Cargar desde Excel**. Esto reemplaza todo el inventario.

## El Excel

Se detecta solo; no hace falta un formato exacto:

- Sirve `.xlsx`, `.xls`, `.ods` y `.csv`. Si hay varias hojas, se elige la que tenga más filas (se puede cambiar).
- Puede tener títulos arriba: se busca la fila de encabezados automáticamente.
- Columnas reconocidas: *Descripción/Nombre/Producto*, *Precio/PVP/Precio venta*, *Código/Ref/SKU*. Si no se reconocen, se eligen a mano en la vista previa.
- Las demás columnas (marca, unidad…) se ven al abrir un producto. Las de **costo, compra, margen o proveedor se ocultan por defecto** para que un cliente no las vea; se pueden mostrar u ocultar en la vista previa.
- Precios como `1500`, `1.500`, `$ 1.234,50` o `1,234.50` se interpretan correctamente.

En `ejemplo/inventario-prueba.xlsx` hay un inventario ficticio de 20.000 productos para probar.

## Cómo busca

- Sin importar mayúsculas ni tildes, con palabras en cualquier orden: `pvc tubo 3/4` encuentra "Tubo PVC presión 3/4"".
- Plurales: `tornillos` encuentra "tornillo".
- Partes de palabras: `torn` encuentra "tornillo".
- Si no hay resultados, prueba con tolerancia a errores de escritura (`martiyo` → "martillo").
- Si se escribe el código exacto, ese producto aparece primero.
- Todo el inventario se carga en memoria al abrir la app: la búsqueda tarda pocos milisegundos aun con decenas de miles de productos.

## Desarrollo

```bash
npm install
npm run dev        # probar en el navegador del PC (guarda en localStorage)
npm run apk        # genera Isaferca.apk firmado en la raíz del proyecto
```

`npm run apk` necesita:

- **JDK 21** (`JAVA_HOME` apuntando a él, p. ej. `C:\Program Files\Java\jdk-21.0.12.1`)
- **Android SDK** (plataforma 36), instalado en `%LOCALAPPDATA%\Android\Sdk`. La ruta está en `android/local.properties`.

### ⚠ Llave de firma: guardar una copia

El APK se firma con `android/keystore/miferreteria.jks`, y sus contraseñas están en `android/keystore.properties`. **Ninguno de los dos se sube a git.** Guarda una copia de ambos en un lugar seguro (Drive, USB).

Android solo instala una actualización encima de la app existente si viene firmada con la **misma llave**. Si se pierde la llave, habrá que desinstalar la app antes de instalar la nueva versión, y se perderán los cambios de precio hechos desde el teléfono (el Excel se puede volver a cargar).

Para publicar una actualización, sube `versionCode` en `android/app/build.gradle` y ejecuta `npm run apk`.

### Logo e ícono

El logo lima está en `assets/marca/logo-lima.svg` y el ícono en `assets/marca/icono-isaferca.svg`, sobre el fondo bosque `#002A16`. Si se cambia, regenerar logo, íconos y pantalla de inicio con:

```bash
node scripts/generar-logo.cjs
npx capacitor-assets generate --android --iconBackgroundColor "#002A16" --splashBackgroundColor "#002A16"
```
