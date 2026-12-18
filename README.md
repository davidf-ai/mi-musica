# Mi música

Reproductor de música personal que funciona **sin conexión** y se puede instalar como app (PWA). Tu biblioteca, portadas, listas y ajustes se guardan en tu propio dispositivo; no hay cuentas, servidor ni anuncios.

- App publicada: https://davidf-ai.github.io/mi-musica/

## Qué hace

- Añadir tus audios (mp3, m4a, wav, ogg, flac…) arrastrándolos o desde el botón **+ Añadir**.
- Reproductor a pantalla completa con disco, formas, anillos de progreso y fondo personalizado por canción.
- Varias canciones en cola, aleatorio, repetir, favoritas, listas propias, listas inteligentes, vistas de **Álbumes** y **Artistas**, y pestaña de **Videos**.
- Letras sincronizadas (`.lrc`), etiquetas con colores, búsqueda sin tildes y lectura de portada/título/artista/álbum en MP3, FLAC, M4A/MP4 y OGG/Opus.
- Panel de efectos de audio rediseñado (slowed + reverb, sped up, phonk, 8D, bass boost…) con intensidad ajustable y accesos rápidos.
- Ecualizador de 5 bandas, efectos visuales al ritmo con detección adaptativa de ritmo/BPM, rendimiento optimizado y modo de bajo rendimiento.
- Recorte de portada por gestos (mover/pellizcar) y ajuste de zoom; fondos con imagen o video.
- Galería de looks, plantillas de estilo, tarjeta para compartir y envío directo entre dispositivos (WebRTC).
- Copia de seguridad completa (incluye videos) con validación de archivos dañados y modo offline real.
- Pantalla de bloqueo del móvil, atajos de teclado, atajos de la PWA, botón de instalar, temas, accesibilidad y modo de bajo rendimiento.

## Cómo usarla

1. Abre la app en el móvil o en la computadora.
2. En el móvil, usa la opción del navegador **Instalar app** o **Añadir a pantalla de inicio**.
3. Pulsa **+ Añadir** y elige tus canciones. Se guardan dentro de la app, no hace falta conexión después.
4. En **Ajustes → Copia de seguridad** puedes exportar un archivo `.mmbk` para respaldar o pasar tu biblioteca a otro dispositivo.

> **Importante:** las canciones viven en el almacenamiento del navegador de ese dispositivo. Si borras los datos del sitio o desinstalas la app sin haber exportado una copia, las pierdes. Exporta una copia de vez en cuando.

## Privacidad

- Todo se procesa y guarda en el dispositivo (IndexedDB y `localStorage`).
- No hay analítica, cuentas ni servicios externos.
- Solo se usa el servidor público STUN de Google cuando eliges **Enviar / Recibir** entre dispositivos para establecer la conexión.

## Estructura

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Estructura HTML de la interfaz |
| `styles.css` | Todos los estilos visuales |
| `app.js` | Lógica de la app (biblioteca, reproductor, efectos, videos…) |
| `sw.js` | Service worker: caché offline y actualizaciones |
| `manifest.webmanifest` | Datos de instalación de la PWA |
| `icon-192.png`, `icon-512.png` | Iconos de la app |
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

Las pruebas abren la app en un Chrome real sin interfaz y comprueban carga, almacenamiento, actualización PWA, modo sin conexión, álbumes/artistas, videos, panel de audio, portada, etiquetas y copias de seguridad.

## Publicar cambios

La app se publica con **GitHub Pages** desde la rama `main`. Al subir cambios a `index.html`, `styles.css`, `app.js` o `sw.js`, GitHub Pages los publica en unos segundos/minutos.

- Sube siempre los archivos que hayas cambiado juntos (por ejemplo `app.js` y `styles.css` si tocaste ambos).
- La primera vez que se actualiza el service worker, si tenías una versión antigua abierta puede verse la anterior: ciérrala y ábrela de nuevo.
- Cuando la app detecta una versión nueva muestra el aviso «Nueva versión lista. Toca aquí para recargar».
- Si cambias archivos cacheados, sube el número de `CACHE` en `sw.js` (por ejemplo `mi-musica-v22` → `mi-musica-v23`).

## Límites conocidos

- No es un servicio de streaming ni incluye música: solo reproduce tus propios archivos.
- La lectura de etiquetas cubre MP3 (ID3v2), FLAC, M4A/MP4 y OGG/Opus; algunos archivos con etiquetas poco comunes pueden no mostrar todos los datos.
- Los formatos de video reproducibles dependen del navegador (MP4/WebM suelen funcionar; MKV/MOV pueden fallar en algunos móviles).
- El fundido entre canciones es por pista (no hay mezcla simultánea de dos canciones).
- El envío entre dispositivos depende de que la red permita la conexión P2P; suele funcionar mejor en la misma Wi-Fi.
- Con bibliotecas muy grandes (varios GB) el navegador puede pedir más espacio o ir más lento en celulares modestos; el **Modo simple** ayuda.
