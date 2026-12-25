# Mi música

Reproductor de música personal que funciona **sin conexión** y se puede instalar como app (PWA). Tu biblioteca, portadas, listas y ajustes se guardan en tu propio dispositivo; no hay cuentas, servidor ni anuncios.

- App publicada: https://davidf-ai.github.io/mi-musica/

## Qué hace

- Añadir tus audios (mp3, m4a, wav, ogg, flac…) arrastrándolos o desde el botón **+ Añadir**.
- Reproductor a pantalla completa con disco, formas, anillos de progreso y fondo personalizado por canción.
- Varias canciones en cola, aleatorio, repetir, favoritas, listas propias, listas inteligentes, vistas de **Álbumes** y **Artistas**, y pestaña de **Videos** con miniaturas y **Picture-in-Picture**.
- Ajustes incluye enlaces a **fuentes legales de música** (Jamendo, Free Music Archive, Internet Archive, Pixabay Music, ccMixter y Bandcamp).
- **Crossfade real** entre canciones (0/2/4/6 s) con doble reproductor y **radio infinita** al terminar la cola.
- **Editar título, artista y álbum** directamente desde la app, con **valoración de 1 a 5 estrellas** y botones para buscar la portada en **Google Imágenes** o la canción en **YouTube** (solo abren la búsqueda en el navegador; no descargan música).
- **Listas inteligentes personalizadas** por reglas (valoración mínima, etiqueta, artista, álbum, reproducciones, favoritas), además de **importar/exportar M3U** e **importar una carpeta** de música en PC.
- **Estadísticas** de tiempo escuchado, reproducciones, canciones, artistas y álbumes más escuchados.
- Letras `.lrc` o `.txt` (y letras incrustadas en archivos): panel con todas las líneas, clic para saltar, ajuste de retraso ±0.5 s, vista sincronizada y **letras a pantalla completa** con fondo desenfocado.
- **Compartir archivos con la app** desde el móvil (Share Target) y abrir audios/videos con Mi música (file handlers).
- Panel de efectos de audio con **46 efectos**: 19 clásicos (slowed, sped up, phonk, 8D, bass boost, lo-fi, concierto, submarino, chiptune, megáfono…) y **27 efectos por género** (salsa brava y romántica, cumbia sonidera, clásica y psicodélica, merengue, bachata, reggaetón, vallenato, ranchera, banda, bolero, tango, flamenco, reggae, dancehall, trap latino, hip-hop, rock, metal, pop, dance, techno, jazz, blues y soul, bossa nova, acústico), con **filtros por categoría**, intensidad ajustable, **presets propios guardados** y comparación **A/B** con el original. Cada efecto es opcional y se aplica solo a la canción que elijas (o a todas si pulsas «Aplicar a todas» en Ajustes).
- **Pestaña Géneros** en Personalizar: un toque aplica a la canción su efecto de audio y su look de género a la vez, con filtros (Latinos, Urbanos, Rock, Relax). Botón «Aplicar el último género a todas» solo si lo confirmas.
- **Pestaña Acerca de** con el crédito **«Creado por David · POR DFCC»** (autor y nombre de la comunidad configurables en `js/core.js`), el propósito de la app, qué puedes hacer, **15 temas de ayuda** (Añadir música en Android, instalación, copias, importar eligiendo canciones, efectos, letras, privacidad, atajos de PC…) y acceso directo desde Ajustes → Ayuda.
- **Galerías visuales limpias** (sin emojis) para estilos de disco (14), efectos con el sonido (11, con **Anillo LED** y **Barras espejo**), efectos de pantalla (20, con **Haces de escenario**, **Tira LED perimetral** y **Reflejo en el piso**), efectos al ritmo (10, con **Pulso de luz** y **Onda expansiva**) y reproductores (5), con etiquetas de rendimiento (Ligero / Medio / Pesado / Parpadea). Las opciones que no aplican se ocultan según el reproductor o marco.
- **Reproductor reorganizado**: tarjeta inferior con tres secciones separadas (barra de avance con tiempos, controles de reproducción y fila de volumen + efecto), barras de avance y volumen con relleno de color y deslizador redondeado, y letra en una píldora aparte. Adaptado a móvil, PC y pantalla horizontal.
- **Movimiento de portada**: **Latido 3D** con los graves y sombra, **Parallax** con el mouse en PC o el giro del celular en móvil, y transición **Giro 3D** al cambiar de canción.
- **Título con degradado**: el título de la canción toma los colores 1 y 2, aclarados u oscurecidos automáticamente según el fondo para que se lea bien; cambia con **Auto**, **Sorpréndeme**, los colores o al pegar una paleta.
- **Copiar colores / Pegar colores** (Personalizar → Disco): copia solo la paleta de 3 colores de una canción y pégala en otra sin cambiar formas, fondo ni efectos; se guarda entre sesiones y muestra una vista previa.
- **Videos más fluidos y sincronizados**: el video sigue la velocidad de la canción (slowed, sped up…), salta al adelantar o atrasar, se pausa al salir o al ocultar el disco y se corrige solo si se desfasa; mientras hay video se limita el dibujo de efectos a 45 fps, se reduce su resolución, se desactivan desenfoques de fondo y el reflejo usa los colores en lugar de redibujar el video (probado con CPU 4× y video real: interfaz a 60 fps y video a ~30 fps).
- **Personalizar más cómodo**: pestañas sin barra horizontal (las 8 caben en PC y se deslizan sin barra en móvil) y panel un poco más alto.
- **Contraste automático** en botones y etiquetas cuando el color de una canción es claro, y reproductor a pantalla completa centrado en PC como en móvil.
- **8 temas de color** (Neón, Atardecer, Bosque, Océano, Rosa, Obsidiana, Menta y Lavanda) con paletas propias en modo claro y oscuro y selector con muestras.
- **Galería de 39 looks con miniaturas** reales de disco (12 clásicos y 27 de género) con filtros por categoría, **BPM estimado visible** y **sensibilidad del ritmo** ajustable por canción.
- **Iconos vectoriales de Lucide** (licencia ISC) en lugar de símbolos de texto: pestañas, reproductor, tarjetas, cola, listas y ajustes. La licencia está en `LICENSE-ICONS.md`.
- Reproductores rediseñados: vinilo, CD, **cassette** con carretes y ventana, y **parlantes** con conos que laten.
- Recorte de portada por gestos (mover/pellizcar) y ajuste de zoom; fondos con imagen o video.
- Galería de looks, plantillas de estilo, tarjeta para compartir y envío directo entre dispositivos (WebRTC).
- Copia de seguridad completa (incluye videos) con validación de archivos dañados e **importación fácil por modos**: al importar una copia eliges **Todo** (canciones + estilos), **Canciones** (solo audio, sin colores ni efectos) o **Estilos** (solo personalización sobre canciones que ya tengas), marcas canciones una a una o álbumes enteros, filtras con el buscador, agrupas por álbum o artista y eliges videos, listas y extras. Incluye **copia automática a una carpeta elegida cada 7 días** (Chrome/Edge/Android compatibles) y modo offline real.
- Código modular en `js/` y pruebas automáticas en Chromium y Firefox (incluye emulación móvil táctil con CPU 4× más lenta).
- Diseño adaptado: interfaz de dos columnas en PC y controles compactos en móviles pequeños; pantalla de bloqueo, atajos de teclado, atajos PWA, botón de instalar, temas, accesibilidad y modo de bajo rendimiento.

## Cómo usarla

1. Abre la app en el móvil o en la computadora.
2. En el móvil, usa la opción del navegador **Instalar app** o **Añadir a pantalla de inicio**.
3. Pulsa **+ Añadir** y elige tus canciones. Se guardan dentro de la app, no hace falta conexión después.
4. En **Ajustes → Copia de seguridad** puedes exportar un archivo `.mmbk` para respaldar o pasar tu biblioteca a otro dispositivo.

> **Importante:** las canciones viven en el almacenamiento del navegador de ese dispositivo. Si borras los datos del sitio o desinstalas la app sin haber exportado una copia, las pierdes. Exporta una copia de vez en cuando.

## Conseguir música legalmente

La app no descarga música de YouTube ni de otras plataformas: solo reproduce tus propios archivos o música descargada legalmente. Si buscas música gratis y legal, puedes usar:

- **Jamendo** (https://jamendo.com) y **Free Music Archive** (https://freemusicarchive.org): artistas independientes con licencias Creative Commons.
- **Internet Archive** (https://archive.org/details/audio): grabaciones de dominio público y colecciones libres.
- **Pixabay Music** (https://pixabay.com/music/) y **ccMixter** (https://ccmixter.org): música libre para proyectos personales.
- **Bandcamp** (https://bandcamp.com): comprar y descargar directamente de artistas.
- **YouTube Audio Library** (https://studio.youtube.com): pistas gratuitas para creadores (requiere cuenta de YouTube).
- También puedes digitalizar tus propios CD o usar música que ya tengas comprada.

Recuerda respetar los derechos de autor y las licencias de cada canción. Los botones «Google Imágenes» y «YouTube» de la app solo abren una búsqueda en el navegador para encontrar portadas o vídeos; no descargan contenido.

## Privacidad

- Todo se procesa y guarda en el dispositivo (IndexedDB y `localStorage`).
- No hay analítica ni cuentas. Los enlaces a Google Imágenes/YouTube y las fuentes legales solo se abren cuando tú los pulsas.
- Solo se usa el servidor público STUN de Google cuando eliges **Enviar / Recibir** entre dispositivos para establecer la conexión.

## Estructura

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Estructura HTML de la interfaz |
| `styles.css` | Todos los estilos visuales |
| `js/core.js` | Estado base, almacenamiento IndexedDB y utilidades |
| `js/library.js` | Tarjetas, biblioteca, ajustes, videos y menús |
| `js/player.js` | Reproductor, crossfade, audio y eventos |
| `js/visuals.js` | Colores, fondo, visualizador y personalización |
| `js/effects.js` | Efectos, plantillas, cola, partículas y looks |
| `js/ui.js` | Favoritas, etiquetas, temas, atajos y accesibilidad |
| `js/extras.js` | Tarjetas, listas inteligentes, etiquetas de archivos, WebRTC y Share Target |
| `js/about.js` | Pestaña Acerca de: créditos, propósito y ayuda |
| `js/icons.js` | Iconos vectoriales (Lucide) y función que los dibuja en los botones |
| `js/init.js` | Arranque de la app |
| `sw.js` | Service worker: caché offline y actualizaciones |
| `manifest.webmanifest` | Datos de instalación de la PWA |
| `icon-192.png`, `icon-512.png` | Iconos de la app |
| `LICENSE-ICONS.md` | Licencia de los iconos de Lucide (ISC) |
| `tests/smoke.cjs` | Pruebas automáticas con Playwright |
| `.github/workflows/ci.yml` | Ejecuta las pruebas en GitHub Actions |
| `IDEAS.md` | Registro de cambios y próximas ideas |
| `README.md` | Este archivo |

## Pruebas

```bash
npm install
npx playwright install chromium
npm test
```

Las pruebas abren la app en un navegador real sin interfaz (Chromium o Firefox según `BROWSER`) y comprueban carga, almacenamiento, actualización PWA, modo sin conexión, álbumes/artistas, videos, panel de audio, portada, etiquetas, copias de seguridad (incluida la importación selectiva por modos y buscador), géneros, efectos visuales y reproductor reorganizado, pestaña Acerca de, título degradado, copiar colores, sincronía de videos, crossfade, Share Target, emulación móvil, iconos y una auditoría que recorre todos los estilos, efectos, reproductores, looks y temas. En CI se ejecuta la matriz Chromium + Firefox (49 comprobaciones por navegador).

## Publicar cambios

La app se publica con **GitHub Pages** desde la rama `main`. Al subir cambios a `index.html`, `styles.css`, la carpeta `js/` o `sw.js`, GitHub Pages los publica en unos segundos/minutos.

- Sube siempre los archivos que hayas cambiado juntos (por ejemplo uno o varios archivos de `js/` y `styles.css` si tocaste ambos).
- La primera vez que se actualiza el service worker, si tenías una versión antigua abierta puede verse la anterior: ciérrala y ábrela de nuevo.
- Cuando la app detecta una versión nueva muestra el aviso «Nueva versión lista. Toca aquí para recargar».
- Si cambias archivos cacheados, sube el número de `CACHE` en `sw.js` (por ejemplo `mi-musica-v24` → `mi-musica-v25`).

## Límites conocidos

- No es un servicio de streaming ni incluye música: solo reproduce tus propios archivos.
- La lectura de etiquetas cubre MP3 (ID3v2), FLAC, M4A/MP4 y OGG/Opus; algunos archivos con etiquetas poco comunes pueden no mostrar todos los datos.
- Los formatos de video reproducibles dependen del navegador (MP4/WebM suelen funcionar; MKV/MOV pueden fallar en algunos móviles).
- El crossfade solo se aplica cuando hay una siguiente canción en la cola (o radio infinita activa); con «Repetir una» o al final sin radio se comporta como reproducción normal.
- Share Target y abrir archivos con la app dependen del navegador/sistema (funciona especialmente bien en Chrome/Android instalado como PWA).
- La copia automática a carpeta usa File System Access API (Chrome/Edge en PC y Chrome/Android compatible); en otros navegadores se usa la exportación manual.
- Las pruebas automáticas cubren Chromium y Firefox. WebKit/Safari no se prueba automáticamente porque el WebKit de Playwright en Windows tiene una limitación al guardar blobs en IndexedDB; en Safari real conviene probar la importación de audio manualmente.
- El envío entre dispositivos depende de que la red permita la conexión P2P; suele funcionar mejor en la misma Wi-Fi.
- Con bibliotecas muy grandes (varios GB) el navegador puede pedir más espacio o ir más lento en celulares modestos; el **Modo simple** ayuda.
