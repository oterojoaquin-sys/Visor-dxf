# Herramientas de agrimensura – cómo está organizada la app

Autor: Joaquín M. Otero · Ingeniero Agrimensor.

App Android sin publicidad para agrimensura: anotador de campo, visor DXF, trabajos y fotogrametría. El paquete sigue siendo `ar.visordxf` para no perder los datos guardados.

## Partes

```
app/src/main/
├── java/ar/visordxf/MainActivity.java   ← "cáscara" Android: WebView, abrir archivos, GPS, receptor RTK (Bluetooth/WiFi), compartir/guardar, HTTP
├── java/ar/visordxf/Archivos.java       ← entrega archivos exportados a otras apps (Google Earth, WhatsApp, Claude)
├── java/ar/visordxf/Letra.java          ← lector de escritura a mano (Google ML Kit)
├── java/ar/visordxf/Fotos.java          ← fotos del plano: copia, niveles de detalle y mosaicos de 512 px
├── AndroidManifest.xml                  ← permisos (internet, ubicación) y "Abrir con" para .dxf
└── assets/                              ← la app en sí (HTML + JS, funciona sin internet)
    ├── index.html        ← pantalla: encabezado con la marca, franja de estado, paneles, barra inferior
    ├── fonts/           ← letras libres equivalentes a Arial, Times, Calibri y Verdana (LICENCIAS.txt)
    ├── plano/           ← opcional: inicio.dxf, plano que se muestra la primera vez (no se sube al repositorio)
    ├── css/retro.css    ← estilo de inicio, anotador y fotogrametría
    ├── img/              ← marca Otero (marca.svg, isotipo.svg)
    ├── lib/              ← LibreDWG en WebAssembly (de mlightcad/libredwg-web v0.9.16, GPL-3.0): libredwg-web.js adaptado a script común + libredwg-web.wasm
    └── js/
        ├── estado.js       estado compartido, configuración guardada y utilidades
        ├── letras.js       estilos de texto: tipografías, trazo SHX propio, códigos de TEXT y MTEXT
        ├── dxf.js          lectura del DXF y armado de la geometría (colores ACI, bloques, cotas) + layouts y ventanas gráficas
        ├── dwg.js          DWG → DXF con LibreDWG (carga diferida la primera vez que se abre un DWG)
        ├── proyeccion.js   Gauss-Krüger POSGAR / Campo Inchauspe / meridiano propio, UTM (directa e inversa)
        ├── fondo.js        fondo satelital / calles debajo del plano
        ├── imagen.js       fotos insertadas en el DXF (IMAGE / IMAGEDEF) o con archivo .jgw
        ├── dibujo.js       dibujo en pantalla (zoom, capas, resaltados, posición, puntos, parcela ARBA)
        ├── interaccion.js  toque, selección de entidades, medición, gestos
        ├── posicion.js     GPS del celular o receptor RTK (NMEA), estado FIX/FLOAT, replanteo, sistemas propios
        ├── puntos.js       toma de puntos (instantánea o promediada)
        ├── exportar.js     CSV / DXF / KML de puntos y plano a Google Earth
        ├── arba.js         búsqueda de parcelas en ARBA por partido-partida
        ├── trabajos.js     base de Notion "Gestión de trámites" y devoluciones → Claude
        ├── ui.js           barra inferior, paneles, capas, abrir archivos, fondo, tema
        ├── ejemplo.js      plano de ejemplo
        ├── marca.js        logo como trazo, para las imágenes exportadas
        ├── trazos.js       anotador: reconocimiento de trazos y cuentas (sin pantalla, se puede probar con node)
        ├── croquisdxf.js   anotador: croquis → DXF (AC1015, cotas DIMENSION; se puede probar con node)
        ├── croquis.js      anotador: pantalla, cotas, gestos, croquis guardados, imagen
        ├── brujula.js      brújula, coordenadas y rumbo entre dos puntos
        ├── guardar.js      elegir destino: celular, Drive o PC
        ├── colores.js      color de la app
        ├── pdf.js          visor de PDF y armado de archivos PDF
        ├── escaner.js      escáner: hojas A4 y plano con varias fotos
        ├── pc.js           PC vinculada: explorador, abrir y guardar
        ├── fotogrametria.js  proyectos de vuelo: ficha técnica, WKT del sistema y pedido para Claude
        ├── inicio.js       pantalla de inicio y botón Atrás
        └── main.js         arranque
```

Los archivos JS se cargan en ese orden y comparten variables globales.

## Puente Android ↔ JS (`window.Android`)

| Método | Para qué |
|---|---|
| `hasPending / pendingName / pendingData` | archivo recibido por "Abrir con" o "Compartir" |
| `fotos()` | fotos cargadas (JSON: id, nombre, ancho, alto, niveles, archivo de ubicación) |
| `startGps / stopGps` | GPS nativo → llama a `window.__gps(lat, lon, precisión)` |
| `copy(texto)` | copiar al portapapeles |
| `asset(ruta)` | lee un archivo de `assets/lib/` en base64 (el .wasm del lector DWG) |
| `http(url, id)` | GET a servicios permitidos (ARBA) → `window.__http(id, código, base64)` |
| `openUrl(url)` | abrir `geo:`, `https:`, `tel:` o la configuración web del receptor (IP local) |
| `rxConnect(tipo, dirección, puerto) / rxClose` | receptor RTK por `bt` o `tcp` → `window.__nmea(líneas)` y `window.__recep(estado, mensaje)` |
| `btList()` | equipos Bluetooth vinculados (JSON) o `PERMISO` / `SIN_BT` / `APAGADO` |
| `keepOn / vibrate` | pantalla encendida, vibración al llegar al punto |
| `share / save / openFile(nombre, tipo, texto)` | compartir, guardar (selector de carpeta) o abrir (Google Earth) un archivo exportado |
| `shareB64 / saveB64(nombre, tipo, base64)` | compartir o guardar una imagen (croquis) |
| `prepararLetra / leerLetra(trazos, antes, id)` | escritura a mano (Letra.java, ML Kit) → `window.__letra(id, estado, candidatos)` |
| `ultimoNombre / ultimoDatos` | último plano abierto |
| `pc(host, clave, método, pedido, base64, id)` | pedido a Puente PC (solo `*.ts.net`) → `window.__http` |
| `pcArchivo(host, clave, pedido, nombre, que)` | trae un archivo y lo abre con otra app, lo sube al Drive, lo comparte o lo guarda |
| `pcTraer(host, clave, pedidos)` | trae archivos de la PC y los abre como si fueran del celular |
| `pdfInfo()`, `pdfDibujar(hoja, x, y, ancho, alto, px, px, id)` | visor de PDF: medidas y dibujo por zonas → `window.__pdfImg` |
| `escanearHojas()`, `hoja(i)` | escáner de Google → `window.__hojas(cantidad)` |
| `brujula(on)`, `declinacion(lat, long, h)` | sensores → `window.__bruj`; modelo magnético mundial |
| `compartirTexto(texto)` | comparte la ubicación |
| `askClaude(texto)` | abrir la app de Claude con un pedido escrito |
| `pickAttachments / sendToClaude(texto)` | adjuntar fotos/PDF y mandar la devolución a la app de Claude |
| `httpPost(url, encabezados, cuerpo, id)` | POST solo a `api.notion.com` → `window.__http` |

## Fotos del plano

`MainActivity.recibir()` lee lo que llega (plano, fotos, .jgw o un ZIP con todo), pasa el plano a la página por `pendingData` y las fotos a `Fotos`.
La página las dibuja pidiendo `https://foto.visordxf/id/nivel/columna/fila`, que `shouldInterceptRequest` responde desde el celular (no sale a internet).
Aviso a la página: `window.__fotos(cantidad, conPlano)` y `window.__recibirErr(mensaje)`.

## Compilación

Cada push a `main` compila en GitHub Actions (`.github/workflows/build.yml`):
chequea la sintaxis de los JS, arma el APK, lo publica en *Releases* y en la rama `apk`.

## Modelo y layouts

`parse()` devuelve el espacio modelo con `layouts`: un objeto por cada `*Paper_Space` con sus entidades de papel, ventanas gráficas
(`vps`: centro y tamaño en el papel, centro y alto de la vista, objetivo, giro, capas congeladas) y límites de la hoja.
`D` apunta al espacio que se está mirando; en un layout `D.paper` es verdadero y `D.model` es el modelo.

## Puente PC (`puente/`)

Programa para Windows, en Go y sin dependencias. Escucha en `127.0.0.1:8765` (lo publica `tailscale serve`) y muestra su panel en `127.0.0.1:8766`, que no se publica.
Pedidos: `GET /estado`, `GET /lista?ruta=`, `GET /archivo?ruta=`, `PUT /archivo?ruta=` (solo archivos nuevos), `PUT /copiar?de=&a=` y `GET /copiar` (cómo va la copia), con `Authorization: Bearer <clave>`.
Compilar: `GOOS=windows GOARCH=amd64 go build -trimpath -ldflags "-s -w -H=windowsgui" -o PuentePC.exe .`

## Plano con varias fotos (`lib/planofotos.js`)

Corre en un Worker con OpenCV (`lib/opencv.js` 5.0, licencia Apache 2.0). Pasos: detalles ORB a tres tamaños → homografías entre pares, comprobadas comparando la tinta de las dos fotos → ajuste conjunto por mínimos cuadrados con la deformación de la lente → perspectiva de frente a partir de la geometría de la cámara → dibujo directo desde cada foto original.
