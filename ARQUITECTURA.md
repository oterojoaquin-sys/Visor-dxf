# Visor DXF – cómo está organizada la app

App Android sin publicidad para ver planos DXF, pensada para agrimensura.

## Partes

```
app/src/main/
├── java/ar/visordxf/MainActivity.java   ← "cáscara" Android: WebView, abrir archivos, GPS, portapapeles, HTTP
├── AndroidManifest.xml                  ← permisos (internet, ubicación) y "Abrir con" para .dxf
└── assets/                              ← la app en sí (HTML + JS, funciona sin internet)
    ├── index.html        ← pantalla: barra, paneles, estilos
    └── js/
        ├── estado.js       estado compartido y utilidades
        ├── dxf.js          lectura del DXF y armado de la geometría (colores ACI, bloques, cotas)
        ├── dibujo.js       dibujo en pantalla (zoom, capas, resaltados, GPS, parcela ARBA)
        ├── interaccion.js  toque, selección de entidades, medición, gestos
        ├── gps.js          proyecciones (Gauss-Krüger POSGAR / Campo Inchauspe, UTM) y GPS
        ├── arba.js         búsqueda de parcelas en ARBA por partido-partida
        ├── ui.js           capas, abrir archivos, botones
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
| `openUrl(url)` | abrir `geo:` o `https:` en otra app |

## Compilación

Cada push a `main` compila en GitHub Actions (`.github/workflows/build.yml`):
chequea la sintaxis de los JS, arma el APK, lo publica en *Releases* y en la rama `apk`.
