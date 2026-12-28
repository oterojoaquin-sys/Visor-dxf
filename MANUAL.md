# Herramientas de agrimensura 3.0 — Minimanual de uso

**Joaquín M. Otero · Ingeniero Agrimensor**

App para hacer croquis en terreno, ver planos DXF en el celular, replantear con el GPS RTK, tomar puntos, consultar los trabajos y pedir procesamientos de vuelos. No tiene publicidad.

---

## 1. Instalar o actualizar

1. Abrí el repositorio **Visor-dxf** en GitHub → **Releases** → la versión más nueva → tocá **HerramientasAgrimensura.apk**.
2. Abrí el archivo descargado. Si Android lo pide, permití "instalar apps desconocidas" para el navegador.
3. Si Android no deja instalarla encima de la anterior, exportá primero tus puntos, desinstalá la versión vieja e instalá la nueva.

## 2. Pantalla de inicio

Al abrir la app elegís: **Anotador**, **Visor DXF**, **Base de datos Notion**, **Fotogrametría**, **Agenda** e **IA** (estas dos últimas, en preparación). Para volver al inicio: la casita, el isotipo del visor o el botón Atrás.

### Anotador (croquis de campo)

- **Dibujar:** hacé la figura con el dedo, de un trazo. Se endereza y se cierra sola, aunque falte el último lado. También podés ir pared por pared: cada línea sigue a la anterior.
- Mientras dibujás se ve cómo va a quedar la figura. El círculo del comienzo se llena cuando se va a cerrar.
- **Rectángulo, Semicubierto y Línea:** arrastrá de esquina a esquina (o de punta a punta). Se apoyan solos en las paredes cercanas.
- **Muro:** elegí la herramienta y pasá el dedo por encima del eje medianero; no hace falta ser preciso, los ejes se ven resaltados. De un solo trazo podés recorrer varios lados, y si pasás solo por una parte, el muro ocupa esa parte. Un toque sobre el lado pone el muro entero. Después elegís **Sobre el eje**, **Adentro** o **Afuera**, y en **Medida** cargás cuánto entra y cuánto sale del eje (por defecto 0,15 y 0,15).
- **Mover sin menú:** dejá el dedo apretado medio segundo sobre una figura, una pared o una esquina y arrastrá. Las figuras se pegan entre sí al soltarlas, y lo que tienen adentro va con ellas.
- **Semicubierto a mano:** hacé una cruz adentro de la figura, en uno o dos trazos.
- **Cotas:** al terminar la figura aparece el teclado con el primer lado marcado. **OK** pasa al siguiente. Después, tocá cualquier línea para poner o cambiar su cota. Se pueden sumar tramos: `3,20 + 1,15`. Los lados sin medir muestran un `8,88` apagado.
- **Confirmar:** con las medidas cargadas tocá **✓ Listo** (o **✓ Confirmar medidas**) y la figura toma su forma real. Todas las figuras del croquis quedan a la misma escala y las pegadas siguen pegadas. En figuras a escuadra alcanza con los lados necesarios: el resto se deduce. Si después corregís una cota, se reacomoda sola.
- **Ángulos que no son rectos:** con los lados solos, un cuadrilátero puede tener muchas formas. La app conserva los ángulos que dibujaste y muestra la superficie con **≈**. Para fijarla, trazá una diagonal de esquina a esquina, tocala y cargá su medida.
- **Tocar adentro de una figura:** muestra superficie y perímetro (en figuras a escuadra y triángulos), avisa si las medidas no cierran, y permite ponerle nombre, abrirla, moverla (o mover una esquina) o borrarla.
- **Libre** no corrige el trazo. **Texto** escribe donde tocás. **Borrar** borra lo que tocás o tachás. Dos dedos: mover y agrandar.
- **Texto:** tocá dónde va y escribí con el dedo en el recuadro, en imprenta o cursiva. En cada pausa la app pasa a texto lo que escribiste y ofrece otras lecturas por si se equivocó. **Dejar a mano** pone tu letra tal cual. Para usar el teclado, tocá el renglón de arriba. La primera vez baja el lector de letra (necesita internet); después anda sin conexión.
- **Foto:** sacala en el momento o elegila de la galería. Arrastrala para ubicarla y tirá de una esquina para agrandarla. Se puede dibujar encima.
- **Menú (≡) → Archivo:** **Nuevo**, **Abrir**, **Guardar** (la primera vez pide el nombre) y **Guardar como**. Lo que vas dibujando queda guardado solo aunque cierres la app. **Guardar o compartir como** da tres formatos: `.croquis` (propio de la app, se vuelve a editar y lleva las fotos), **DXF** (en metros, con las cotas como objetos de cota; va sin las fotos) y **PNG** (imagen con tu marca). También está la pantalla clara para el sol.

Lo que no confirmaste queda a ojo: ahí valen las cotas escritas.

### PC

Muestra los discos de tu PC siempre que esté prendida, estés donde estés. Tocá un plano (DXF, DWG, ZIP), una foto o un `.croquis` y se abre en la app. En el croquis, **Guardar o compartir → Guardar en la PC** deja el archivo en la carpeta que elijas.

Las fotos se abren con el lector de imágenes del celular, y los Word, Excel o videos con la app que uses para eso. Tocando **···** al lado de un archivo podés:

- **Subir al Drive:** se abre la app de Drive y elegís cuenta y carpeta. El archivo pasa por el celular.
- **Copiar a otra carpeta de la PC:** si elegís el disco G, queda en tu Drive sin gastar datos del celular. Es lo mejor para archivos grandes. Hace falta Puente PC 1.2.
- **Guardar en el celular**, **Compartir** o **Poner en el visor de planos** (para una foto georreferenciada).

**Vincular (una sola vez):**

1. En la PC, instalá Tailscale (<https://tailscale.com/download/windows>) y entrá con tu cuenta.
2. En la PC, abrí **PuentePC.exe**. Se abre un panel: tocá **Vincular** y **Activar** el arranque con Windows. La primera vez, Tailscale puede pedir que aceptes en su página.
3. En el celular, instalá Tailscale y entrá con la misma cuenta.
4. En la app: **PC** → copiá la dirección y la clave que muestra el panel → **Vincular**.

La PC tiene que estar prendida, con tu sesión de Windows iniciada y sin suspender. Puente PC pide la clave en cada pedido, no borra, no reemplaza, no ejecuta nada y no muestra las carpetas del sistema. Si perdés el celular, cambiá la clave desde el panel.

**Ver la pantalla** abre el Escritorio Remoto de Chrome, que se configura aparte en <https://remotedesktop.google.com/access>.

### Brújula y GPS

- **Brújula:** apoyá el celular plano (la burbuja al centro) o paralo y mirá hacia donde apunta la cámara. Elegí norte **verdadero**, **magnético** o de **cuadrícula** (la del sistema elegido en Posición). **Fijar la lectura** la congela.
- **Coordenadas:** latitud y longitud en grados, minutos y segundos o decimales, más X e Y del sistema elegido. Usa el GPS del celular o el receptor RTK, según lo elegido en Posición.
- **Rumbo entre dos puntos:** marcá A y B con el GPS o elegí dos puntos medidos. Da distancia, azimut verdadero y azimut de cuadrícula, con el error que surge de la precisión de los puntos.

La brújula de un celular puede errar varios grados y el metal la desvía: sirve para orientarse, no para medir ángulos. Para un rumbo de trabajo usá dos puntos medidos con RTK.

### Escáner

**Hoja A4:** abre la cámara, recorta y endereza sola cada hoja. Se pueden sumar varias en un PDF. La primera vez, Google baja el escáner y hace falta internet.

**Plano grande:**

1. Estirá el plano sobre algo más oscuro que el papel, con luz pareja y sin pliegues levantados.
2. Sacá una foto del plano entero y otras de cerca, de a franjas, que repitan un tercio de la anterior. Lo más rápido es usar la cámara común y después **Elegir fotos** todas juntas (hasta 40).
3. **Unir las fotos.** Si alguna no se pudo unir, avisa cuál.
4. Acomodá los cuatro puntos en las esquinas del papel y poné la medida de la hoja. Si coincide con un formato conocido, la propone.
5. **Crear el PDF:** sale en tamaño real. Muestra el error medio de la unión, en milímetros.

El error de unión no incluye las ondas del papel ni cuánto se estiró. Antes de medir sobre el PDF, controlá una distancia conocida en cada dirección.

### Guardar en…

Los escaneos, los PDF, los croquis, los puntos y el KML se guardan donde elijas, cada vez:

- **Celular:** en Descargas, carpeta Agrimensura.
- **Google Drive:** se abre la app de Drive para elegir cuenta y carpeta.
- **PC:** en la carpeta que elijas, con la PC prendida y vinculada.

Nunca reemplaza un archivo que ya existe.

### Colores

En el inicio, **Colores** cambia el color principal. Con **Otro tono** se elige cualquiera.

### Visor PDF

Pellizcá para acercar, tocá dos veces para acercar o volver a la hoja entera. **Compartir** y **Guardar** mandan el PDF original.

### WhatsApp laboral

Abre WhatsApp Business. En **Base de datos Notion**, cada trabajo con teléfono tiene el botón **WhatsApp** para escribirle al cliente. Si el número laboral está en otro teléfono, instalá WhatsApp Business en este y vinculalo como dispositivo complementario: en el teléfono del trabajo, *Dispositivos vinculados → Vincular un dispositivo*, y escaneá el código. Abrí WhatsApp en ese teléfono al menos cada 14 días para que no se desvincule.

### Facturador ARCA

Abre el facturador oficial para monotributistas (tiques C a consumidor final). Se entra con CUIT y clave fiscal: la app no los ve ni los guarda. Para otros comprobantes, usá Comprobantes en línea.

### Fotogrametría

Cada vuelo es un **proyecto** con su ficha, que queda guardada en el celular.

1. **Proyecto nuevo:** nombre, fecha, disco y carpeta. Con la PC vinculada, **Explorar la PC** deja elegir las carpetas. El **nombre especial** (por ejemplo `FG-20261226 Manzana 30`) se arma solo y se puede cambiar.
2. **Sistema de coordenadas:** marco (POSGAR 2007, POSGAR 94, Campo Inchauspe, WGS 84), faja, UTM o meridiano propio con falso Este, falso Norte y escala. Se puede copiar de los sistemas del visor. El pedido lleva el WKT para el `.prj`.
3. **Base y GPS, Vuelo y cámara, Puntos fijos y de chequeo, Procesamiento:** completá lo que tengas. Podés incluir los puntos tomados con la app.
4. Marcá los pasos en **Qué hacer ahora**. **Ver el pedido** lo muestra antes de mandarlo.
5. **Enviar a Claude** abre la app de Claude con todo escrito. El pedido le indica que nombre el chat con el nombre especial.

Los pedidos siguientes del mismo proyecto llevan la ficha completa otra vez. **Copiar** arma un proyecto nuevo con los mismos datos técnicos. El trabajo se hace en la PC, que tiene que estar prendida, con la app de Claude abierta y la carpeta conectada.

## 2 bis. La pantalla del visor

- **Arriba:** tu marca, el nombre del plano y el botón **Abrir**.
- **Franja de estado** (con la posición activa): calidad (**RTK FIX** en verde, **FLOAT** en naranja, **Autónomo** en rojo), satélites, precisión, edad de la corrección y coordenadas X, Y, Z.
- **El plano:** arrastrá para moverte y pellizcá para hacer zoom. Abajo a la derecha: **ver todo** y **centrar en mí**.
- **Pie:** el panel de replanteo y la información de lo que tocaste.
- **Barra inferior:** Capas · Medir · Posición · Puntos · Trabajos · Más.

## 3. Abrir un plano

Al entrar, el visor muestra el último plano que abriste.

- **Abrir** → elegí el DXF, o desde el administrador de archivos: tocá el DXF → *Abrir con* → **Herramientas de agrimensura**. También podés *Compartir* el archivo hacia la app.
- Los DWG también se abren (la primera vez tarda unos segundos).
- **Con foto de fondo (ortofoto):** el DXF y la foto son dos archivos. Abrí el **ZIP** que trae los dos, o en **Abrir** elegí los dos juntos (mantené apretado el primero y tocá el segundo). Si abriste solo el DXF, tocá **Elegir foto** en el aviso.
- La foto se apaga desde **Capas** y se aclara desde **Más → Intensidad de la foto**. Tiene que ser JPG, PNG o WebP; TIFF no.
- **Capas:** prendé y apagá las capas.

## 4. Elegir el sistema de coordenadas

En **Posición → Sistema de coordenadas del plano** elegí el sistema en el que está dibujado el DXF.

**Sistema con meridiano propio (el que usás con la base):**

1. **Posición → ＋ Nuevo sistema con meridiano propio**.
2. Escribí un nombre (ej. "Base Manzana 30") y el **meridiano central**, por ejemplo `58 47 12,35` (se asume Oeste). Otra opción: parate sobre la base con la posición activa y tocá **Usar mi posición actual**.
3. Ya vienen cargados falso Este 5.500.000, falso Norte 0 y escala 1, como la faja 5 oficial. Se pueden cambiar en *Cambiar falso Este / Norte / escala*.
4. **Guardar sistema.** Queda elegido y guardado para la próxima vez.

> Usá exactamente el mismo meridiano que cargaste en la controladora: así el G3 y el DXF coinciden.

## 5. Conectar el receptor RTK (South G3 / G1)

El receptor atiende un solo equipo a la vez: **desconectá la controladora** antes de conectar el celular.

**Por Bluetooth**

1. La primera vez, vinculá el receptor en *Ajustes de Android → Bluetooth*.
2. En la app: **Posición → RTK Bluetooth → Elegir receptor vinculado** → elegilo. Si Android pide el permiso de *Dispositivos cercanos*, aceptalo.
3. **Conectar receptor.**

**Por WiFi**

1. Conectá el celular a la red WiFi del receptor.
2. Tocá **Abrir configuración web del receptor** (con la IP que usás para configurarlo). En la parte de salida de datos activá **NMEA por TCP (servidor)** con los mensajes **GGA** (y si se puede **GST** y **RMC**) y anotá el puerto.
3. En la app: **Posición → RTK WiFi**, cargá la IP y el puerto → **Conectar receptor**.

**Correcciones:** las sigue recibiendo el receptor por radio desde tu base, como siempre. La app solo lee la posición.

**Si no anda:** si la franja dice "No llegan datos del receptor", falta activar la salida NMEA (GGA) en el receptor. Si no conecta, revisá que la controladora esté desconectada y que el receptor esté encendido. La app reintenta sola cada 3 segundos.

**Altura de antena:** si ya la cargaste en el receptor, dejá **0** en la app. Si no, cargala en *Posición → Altura de antena* y la app la descuenta de la Z.

## 6. Replantear

1. Elegí el destino de alguna de estas formas:
   - Tocá una línea o polilínea: el destino es el **vértice más cercano** al toque (marcado con un círculo). Tocá otra fila de la lista para cambiarlo.
   - Tocá un lugar vacío → **Replantear este punto**.
   - **Más → Ir a coordenadas:** tipeá X e Y.
   - **Puntos → Ir** sobre un punto medido.
   - **ARBA → Ir con GPS** al centro de una parcela.
2. Con la posición activa, el panel del pie muestra la **distancia**, el **azimut** y cuánto te falta **al Norte/Sur** y **al Este/Oeste**. Cuando caminás, también muestra cuánto te falta **adelante/atrás** y **a la derecha/izquierda**.
3. Cuando estás a menos de la distancia de *Aviso de llegada* (por defecto 0,05 m), el panel se pone verde y el celular **vibra**.

Con la posición activa la pantalla queda encendida (se puede cambiar en Posición → Opciones).

## 7. Tomar puntos

1. **Puntos** → escribí nombre y código (opcionales: el nombre se numera solo, P1, P2…).
2. Elegí **Instantánea** o **Promedio 5 / 10 / 30 s** → **Tomar punto**.
3. Cada punto guarda calidad, precisión y Z. Si no estaba en **RTK FIX**, la app te avisa.
4. **Exportar:** elegí **CSV**, **DXF** o **KML** → **Compartir** (WhatsApp, Drive, mail) o **Guardar en el celular**.
   - El CSV usa `;` y coma decimal, y se abre directo en Excel.
   - El DXF trae las capas PUNTOS_MEDIDOS y PUNTOS_NOMBRES.

Los puntos quedan guardados en el celular aunque cierres la app. Guardan latitud y longitud, así que si cambiás de sistema se recalculan solos.

## 8. Medir

**Medir** → tocá puntos del plano (se enganchan a los vértices). Muestra la distancia, el azimut, ΔX y ΔY del tramo, y con 3 puntos o más, el perímetro y la superficie. **Borrar medición** para empezar de nuevo.

## 9. Fondo satelital y Google Earth

- **Más → Fondo del plano:** *Satélite* o *Calles*, con la intensidad regulable. Necesita internet y que el sistema de coordenadas sea el correcto.
- **Más → Abrir el plano en Google Earth:** exporta el plano en KML (cada capa en una carpeta) y lo abre en Google Earth. **Compartir KML** lo manda por WhatsApp, Drive, etc.

## 10. ARBA

**Más → Buscar parcela en ARBA** → partido-partida (ej. `074-080368`). Muestra la parcela sobre el plano, la latitud y longitud para copiar, los vértices en tu sistema, **Ir con GPS** y **Abrir en Maps**.

## 11. Trabajos (base de Notion)

**Conectar (una sola vez):**

1. En la computadora, entrá a <https://www.notion.so/profile/integrations> → **Nueva integración** → tipo *Interna*, en tu espacio de trabajo. Ponele de nombre "Visor DXF".
2. Copiá la **clave secreta** (empieza con `ntn_`).
3. En Notion, abrí la base **Gestión de trámites** → menú **···** → **Conexiones** → agregá "Visor DXF".
4. En la app: **Trabajos** → pegá la clave → **Conectar**. La base ya viene cargada.

**Usarla:** buscá por cliente, partida o trámite, o filtrá por estado. Cada trabajo muestra el estado y el estado del SIC (la columna que completa Claude). Tiene los botones **Ver parcela en ARBA**, **Llamar** y **Abrir en Notion**. La app solo lee la base: no cambia nada. Si no hay internet, muestra la última copia guardada.

**Cargar una devolución:**

1. Abrí el trabajo → **Cargar devolución**. También está **Cargar devolución sin trabajo asociado** al final de la lista.
2. Elegí quién la devolvió y escribí las observaciones del visador.
3. **Adjuntar fotos o PDF** de la devolución.
4. **Enviar a Claude:** se abre la app de Claude con el texto armado (datos del trámite y observaciones) y los adjuntos. Mandalo y lo sumo al proyecto de previsado. El texto también queda copiado por si querés pegarlo en otro lado.

## 12. Otras opciones

- **Más → Fondo claro / oscuro.**
- **Copiar coordenadas:** al tocar una entidad, copia la lista de vértices separada por tabulaciones, lista para pegar en Excel.

---

*Herramientas de agrimensura · desarrollado por Joaquín M. Otero, Ingeniero Agrimensor.*
