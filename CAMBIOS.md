# Cambios

## 3.3
- PC: las fotos se abren con el lector de imágenes del celular; Word, Excel, videos y otros, con la app que corresponda. En cada archivo, **···** permite subirlo al Drive, copiarlo a otra carpeta de la PC o al disco G, guardarlo en el celular, compartirlo o ponerlo en el visor de planos.
- Puente PC 1.2: copia archivos dentro de la PC y muestra más tipos.
- Brújula y GPS: rumbo respecto del norte verdadero, magnético o de cuadrícula, con nivel de burbuja y aviso de metal cerca. Latitud y longitud, coordenadas planas, copiar, compartir, ver en el mapa y guardar punto. Rumbo y distancia entre dos puntos.

## 3.2
- Visor PDF: hojas a cualquier tamaño, zoom nítido, compartir y guardar. Abre desde "Abrir con", desde WhatsApp o Drive y desde la PC.
- Escáner: **Hoja A4** (una o varias hojas, con el escáner de Google) o **Plano grande** (une varias fotos, endereza la hoja y genera un PDF en tamaño real).
- Puente PC 1.1: acepta guardar PDF.
- **Guardar en…**: escaneos, PDF, croquis, puntos y KML van al celular (Descargas/Agrimensura), a Google Drive o a la PC. Siempre se elige.
- Colores: doce para elegir y un control para cualquier otro tono.

## 3.1
- PC: explora los discos de la PC desde el celular mientras esté prendida, abre planos y fotos en el visor y guarda croquis allá. Usa Puente PC (carpeta `puente/`) por la red privada de Tailscale. No borra, no reemplaza y no ejecuta nada.
- Fotogrametría: las carpetas de origen y destino, los fijos y los crudos de la base se eligen explorando la PC.
- Acceso al escritorio remoto de Chrome para ver la pantalla de la PC.

## 3.0
- Nuevo nombre: Herramientas de agrimensura. Pantalla de inicio negra y turquesa con la marca Otero: Anotador, Visor DXF, Base de datos Notion, Fotogrametría, Agenda e IA (estas dos, en preparación).
- Anotador: croquis de campo con el dedo. Figuras que se enderezan y se cierran solas, cruz de semicubierto, cotas tipeadas por lado, nombres, textos, superficie y control de cierre, varios croquis guardados, imagen con la marca para compartir.
- Anotador, ajuste a escala: se dibuja a ojo, se cargan las medidas y al confirmar la figura toma su forma real, pegada a las que ya están a escala. Las diagonales medidas fijan los ángulos.
- Anotador, muros: se pintan con el dedo sobre los ejes medianeros, enteros o en parte, con la medida a cada lado del eje. En el DXF van en la capa MUROS, con sus cotas.
- Anotador, dibujo: vista previa en vivo, rectángulo, semicubierto y línea arrastrando, mover figuras, paredes y esquinas con el dedo apretado, y figuras que se pegan entre sí. Exporta a `.croquis`, DXF con cotas DIMENSION y PNG.
- Anotador, archivo: guardar con nombre, abrir, guardar como, y copia en archivo `.croquis`. Textos escritos a mano (imprenta o cursiva) que se pasan a letra dentro del celular. Fotos de la cámara o la galería.
- Visor, más parecido a AutoCAD: rellenos y sombreados, tipos de línea con letras (alambrado, muros), letras por estilo (Arial, Times, Calibri, Verdana, condensadas y SHX), párrafos con ancho, subrayados, fracciones, textos comprimidos o inclinados, flechas y sólidos rellenos, tablas, polilíneas con ancho, puntos según PDMODE, orden de dibujo, capas congeladas por ventana, contorno de ventanas y hoja blanca en los layouts.
- El visor arranca con el último plano abierto.
- Facturador ARCA: acceso al facturador oficial para monotributistas.
- WhatsApp laboral: botón en el inicio y en cada trabajo con teléfono.
- Fotogrametría: proyectos con ficha técnica completa (archivos, sistema de coordenadas con WKT, base, vuelo, fijos y chequeo, procesamiento). Arma el pedido con un nombre especial y lo manda a Claude para ejecutarlo en la PC.
- El botón Atrás de Android vuelve al inicio en lugar de cerrar la app.

## 2.2
- Muestra la foto de fondo (ortofoto) insertada en el DXF, en su posición, escala y giro, tanto en el modelo como en los layouts. Se prende y apaga con su capa.
- Abre un ZIP con el DXF y la foto adentro, o los dos archivos elegidos juntos. Si falta la foto, marca el contorno y deja elegirla.
- También ubica una foto con su archivo de coordenadas (.jgw, .pgw) aunque no esté insertada en el DXF.
- Fotos grandes: se leen en mosaicos con niveles de detalle, sin cargarlas enteras en memoria.
- Más → Foto del plano: intensidad de la foto. Formatos: JPG, PNG y WebP (Android no lee TIFF).

## 2.1
- Abre archivos DWG (R13 a 2018 y posteriores con formato 2018) sin internet: LibreDWG en WebAssembly los convierte a DXF dentro del celular. También aparece en "Abrir con" para .dwg.
- Espacio modelo y layouts: pestañas arriba del plano para pasar del modelo a cada layout. Los layouts muestran la hoja, las ventanas gráficas con el modelo (escala, centro, objetivo y giro de la vista, capas congeladas por ventana) y lo dibujado en el papel. Vale para DXF y DWG.
- En los layouts se apagan el fondo satelital, la posición y los puntos (son coordenadas del papel, no del terreno).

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
