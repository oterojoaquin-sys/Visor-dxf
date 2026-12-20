# Cambios

## 2.0
- Marca Otero: ícono, pantalla de inicio, encabezado, Acerca de y archivos exportados.
- Interfaz nueva: barra inferior (Capas, Medir, Posición, Puntos, Trabajos, Más), franja de estado de la posición, panel de replanteo con flecha.
- Receptor RTK South (G3/G1) por Bluetooth o WiFi: lee NMEA (GGA, GST, RMC), muestra RTK FIX / FLOAT, satélites, precisión y edad de la corrección.
- Sistemas Gauss-Krüger con meridiano central propio (en la base), falso Este 5.500.000, falso Norte 0, escala 1.
- Replanteo: distancia, azimut, Norte/Sur y Este/Oeste; adelante/derecha al caminar; vibra al llegar.
- Toma de puntos instantánea o promediada; exporta CSV, DXF y KML.
- Fondo satelital (Esri) o de calles (OpenStreetMap) debajo del plano; plano completo a Google Earth (KML).
- Ir a coordenadas tipeadas.
- Trabajos: lee la base de Notion "Gestión de trámites"; ver parcela en ARBA, llamar, abrir en Notion; cargar devoluciones y mandarlas a Claude.

## 1.3
- Al seleccionar, los vértices se rotulan en el plano (P1, P2…) igual que en la lista; tocar una fila centra ese vértice. La parcela de ARBA rotula V1, V2…

## 1.2
- Búsqueda de parcela en ARBA por partido-partida: lat/long para copiar, parcela dibujada sobre el plano, vértices en el sistema elegido, ir con GPS, abrir en Maps.
- Código separado en módulos (ver ARQUITECTURA.md).

## 1.1
- Selección de entidades con un toque: coordenadas de extremos, vértices, centro, inserción; copiar coordenadas.
- GPS sobre el plano (Gauss-Krüger POSGAR y Campo Inchauspe fajas 1–7, UTM 18–21 Sur), distancia y rumbo al punto elegido.

## 1.0
- Visor DXF: capas, zoom, medición de distancias, azimut, perímetro y superficie.
