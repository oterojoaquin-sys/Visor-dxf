# Visor DXF – cómo está organizada la app

Autor: Joaquín M. Otero · Ingeniero Agrimensor.

App Android sin publicidad para ver planos DXF, pensada para agrimensura.

## Partes

```
app/src/main/
├── java/ar/visordxf/MainActivity.java   ← "cáscara" Android: WebView, abrir archivos, GPS, receptor RTK (Bluetooth/WiFi), compartir/guardar, HTTP
├── java/ar/visordxf/Archivos.java       ← entrega archivos exportados a otras apps (Google Earth, WhatsApp, Claude)
├── AndroidManifest.xml                  ← permisos (internet, ubicación) y "Abrir con" para .dxf
└── assets/                              ← la app en sí (HTML + JS, funciona sin internet)
    ├── index.html        ← pantalla: encabezado con la marca, franja de estado, paneles, barra inferior
    ├── img/              ← marca Otero (marca.svg, isotipo.svg)
    └── js/
        ├── estado.js       estado compartido, configuración guardada y utilidades
        ├── dxf.js          lectura del DXF y armado de la geometría (colores ACI, bloques, cotas)
        ├── proyeccion.js   Gauss-Krüger POSGAR / Campo Inchauspe / meridiano propio, UTM (directa e inversa)
        ├── fondo.js        fondo satelital / calles debajo del plano
        ├── dibujo.js       dibujo en pantalla (zoom, capas, resaltados, posición, puntos, parcela ARBA)
        ├── interaccion.js  toque, selección de entidades, medición, gestos
        ├── posicion.js     GPS del celular o receptor RTK (NMEA), estado FIX/FLOAT, replanteo, sistemas propios
        ├── puntos.js       toma de puntos (instantánea o promediada)
        ├── exportar.js     CSV / DXF / KML de puntos y plano a Google Earth
        ├── arba.js         búsqueda de parcelas en ARBA por partido-partida
        ├── trabajos.js     base de Notion "Gestión de trámites" y devoluciones → Claude
        ├── ui.js           barra inferior, paneles, capas, abrir archivos, fondo, tema
        ├── ejemplo.js      plano de ejemplo
        └── main.js         arranque
```

Los archivos JS se cargan en ese orden y comparten variables globales.

## Puente Android ↔ JS (`window.Android`)

| Método | Para qué |
|---|---|
| `hasPending / pendingName / pendingData` | archivo recibido por "Abrir con" o "Compartir" |
| `startGps / stopGps` | GPS nativo → llama a `window.__gps(lat, lon, precisión)` |
| `copy(texto)` | copiar al portapapeles |
| `http(url, id)` | GET a servicios permitidos (ARBA) → `window.__http(id, código, base64)` |
| `openUrl(url)` | abrir `geo:`, `https:`, `tel:` o la configuración web del receptor (IP local) |
| `rxConnect(tipo, dirección, puerto) / rxClose` | receptor RTK por `bt` o `tcp` → `window.__nmea(líneas)` y `window.__recep(estado, mensaje)` |
| `btList()` | equipos Bluetooth vinculados (JSON) o `PERMISO` / `SIN_BT` / `APAGADO` |
| `keepOn / vibrate` | pantalla encendida, vibración al llegar al punto |
| `share / save / openFile(nombre, tipo, texto)` | compartir, guardar (selector de carpeta) o abrir (Google Earth) un archivo exportado |
| `pickAttachments / sendToClaude(texto)` | adjuntar fotos/PDF y mandar la devolución a la app de Claude |
| `httpPost(url, encabezados, cuerpo, id)` | POST solo a `api.notion.com` → `window.__http` |

## Compilación

Cada push a `main` compila en GitHub Actions (`.github/workflows/build.yml`):
chequea la sintaxis de los JS, arma el APK, lo publica en *Releases* y en la rama `apk`.
