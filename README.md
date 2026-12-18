# Mi música

Reproductor de música personal que funciona **sin conexión** y se puede instalar como app (PWA). Tu biblioteca, portadas, listas y ajustes se guardan en tu propio dispositivo; no hay cuentas, servidor ni anuncios.

- App publicada: https://davidf-ai.github.io/mi-musica/

## Qué hace

- Añadir tus audios (mp3, m4a, wav, ogg, flac…) arrastrándolos o desde el botón **+ Añadir**.
- Reproductor a pantalla completa con disco, formas, anillos de progreso y fondo personalizado por canción.
- Varias canciones en cola, aleatorio, repetir, favoritas, listas propias y listas inteligentes.
- Letras sincronizadas (`.lrc`), etiquetas con colores, búsqueda sin tildes y lectura de portada/artista/álbum de mp3.
- Ecualizador de 5 bandas, efectos de audio (slowed + reverb, sped up, 8D, bass boost…) y efectos visuales al ritmo.
- Galería de looks, plantillas de estilo, tarjeta para compartir y envío directo entre dispositivos (WebRTC).
- Copia de seguridad completa en un archivo y modo offline real.
- Pantalla de bloqueo del móvil, atajos de teclado, temas, accesibilidad y modo de bajo rendimiento.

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
| `index.html` | Toda la interfaz, estilos y lógica de la app |
| `sw.js` | Service worker: caché offline y actualizaciones |
| `manifest.webmanifest` | Datos de instalación de la PWA |
| `icon-192.png`, `icon-512.png` | Iconos de la app |
| `IDEAS.md` | Registro de cambios y próximas ideas |
| `README.md` | Este archivo |

## Publicar cambios

La app se publica con **GitHub Pages** desde la rama `main`. Al subir cambios a `index.html` o `sw.js`, GitHub Pages los publica en unos segundos/minutos.

- La primera vez que se actualiza el service worker, si tenías una versión antigua abierta puede verse la anterior: ciérrala y ábrela de nuevo.
- Cuando la app detecta una versión nueva muestra el aviso «Nueva versión lista. Toca aquí para recargar».
- Si cambias archivos cacheados, sube el número de `CACHE` en `sw.js` (por ejemplo `mi-musica-v20` → `mi-musica-v21`).

## Límites conocidos

- No es un servicio de streaming ni incluye música: solo reproduce tus propios archivos.
- La lectura de portada/artista/álbum está pensada para mp3 con etiquetas ID3v2.
- El envío entre dispositivos depende de que la red permita la conexión P2P; suele funcionar mejor en la misma Wi-Fi.
- Con bibliotecas muy grandes (varios GB) el navegador puede pedir más espacio o ir más lento en celulares modestos; el **Modo simple** ayuda.
