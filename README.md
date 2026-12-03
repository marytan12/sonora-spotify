# Sonora 🎧

Cliente web completo para Spotify construido con **React + Vite** sobre la **Spotify Web API** y el **Web Playback SDK**.

## Funciones

- **Login seguro con PKCE** (sin client secret en el navegador) y renovación automática del token
- **Reproductor completo**: play/pausa, anterior/siguiente, barra de progreso con seek, volumen y silencio, aleatorio, repetir (todo / canción)
- **Reproductor web integrado** (Web Playback SDK): el navegador se convierte en un dispositivo de Spotify
- **Dispositivos**: lista de dispositivos conectados y transferencia de la reproducción
- **Cola**: ver la cola y añadir canciones
- **Búsqueda** de canciones, artistas, álbumes, playlists, podcasts y episodios con filtros y paginación
- **Biblioteca**: playlists, artistas seguidos, álbumes, podcasts, episodios guardados y "Canciones que te gustan"
- **Playlists**: crear, editar nombre/descripción/visibilidad/colaborativa, cambiar portada, añadir, quitar y reordenar canciones, eliminar, seguir playlists ajenas
- **Álbumes, artistas y podcasts**: páginas de detalle, guardar/seguir
- **Me gusta**: guardar o quitar canciones con un clic
- **Perfil y estadísticas**: canciones y artistas top (4 semanas / 6 meses / siempre), géneros favoritos, escuchado recientemente
- **Sonando ahora** a pantalla completa: fondo inmersivo con la portada difuminada, colores sacados de la portada, pantalla completa
- **Spotify Canvas**: los vídeos en bucle de cada canción, en la portada o de fondo (vía `api/canvas.js`)
- **Letras en tiempo real** (LRCLIB y NetEase): la frase actual se rellena mientras suena, palabra a palabra con los tiempos
  reales de cada palabra cuando la fuente los tiene; pulsa una frase para saltar a ella y ajusta la sincronía de cada canción
- **Personalización**: tema claro/oscuro/según el sistema, color de acento, tamaño del texto, densidad, transparencia del
  cristal, barra superior, sección de inicio, secciones de «Escuchar», doble clic, atajos de teclado configurables,
  volumen al abrir y subida suave del volumen
- **Sonando ahora a tu gusto**: diseños (clásico, portada grande, solo letra, estudio), fondo (portada, foto del artista,
  degradado, color liso), velocidad del fondo que respira, modo reloj, estilo, fuente, grosor y color de la letra, y
  preajustes guardados
- **Modo ambiente**: ábrelo desde el reproductor o con `A` (configurable) y sal con `Esc`. Los controles se
  ocultan tras tres segundos y reaparecen al interactuar. En los preajustes de «Sonando ahora» puedes elegir
  cómo se abre y activar la variante estática con portada y letra. La preferencia del sistema de reducir
  movimiento también desactiva los Canvas y las animaciones de esta vista.
- **Demo interactiva**: desde la pantalla de entrada, prueba con una pista instrumental de muestra,
  texto sincronizado y los preajustes de serie sin conectar Spotify.
- Diseño **liquid glass** con el arte como protagonista, iconos estilo iOS (Ionicons) y versión móvil

> Adaptado a los cambios de la API de Spotify de febrero de 2026 para apps en modo desarrollo
> (`/me/library`, `/playlists/{id}/items`, búsqueda limitada a 10 resultados por página, etc.).

## Configuración

1. Crea una app en <https://developer.spotify.com/dashboard> y marca **Web API** y **Web Playback SDK**.
2. Añade estas **Redirect URIs** en la configuración de la app:
   - `http://127.0.0.1:5173/callback` (desarrollo; Spotify no acepta `localhost`)
   - `https://TU-DOMINIO.vercel.app/callback` (producción)
3. En modo desarrollo, añade en **User Management** las cuentas de Spotify que vayan a usar la app (máx. 5).
4. Copia `.env.example` a `.env` y pon tu Client ID. **Nunca** pongas el client secret: no hace falta.

```bash
npm install
npm run dev
```

Abre <http://127.0.0.1:5173>.

Ejecuta `npm test` con Node.js 24 para comprobar la sesión, los límites de Spotify, Canvas y la sincronía.
GitHub Actions ejecuta las pruebas y `npm run build` en cada push y pull request.

## Despliegue

Proyecto listo para Vercel (`vercel.json` incluye la reescritura SPA para `/callback`).
Define la variable de entorno `VITE_SPOTIFY_CLIENT_ID` en el proyecto.

## Tu resumen

En «Resumen» puedes elegir el periodo de tus tops, década favorita, variedad y géneros (4 semanas, 6 meses
o el último año). La franja del día y la canción «En bucle» se calculan con las últimas 30 escuchas
que devuelve Spotify, o con las que haya disponibles.
El botón «Compartir resumen» genera una tarjeta en imagen (1080×1920) para descargarla o compartirla.

## App para Windows 11

`public/descargas/Sonora.exe` (descargable desde el perfil) abre Sonora en su propia ventana usando Chrome o Edge
en modo aplicación. Se usa el navegador y no Electron porque la reproducción de Spotify en el navegador necesita
Widevine, que Chrome y Edge incluyen y Electron no. Para volver a compilarlo: `desktop\build.cmd` (usa el
compilador de C# de .NET Framework 4, incluido en Windows). La web también es instalable como app (manifiesto PWA).

## Canvas y letras

- **Canvas**: la API pública de Spotify no incluye estos vídeos. Sonora consulta la página pública de
  [Canvas Downloader](https://www.canvasdownloader.com/) y reproduce el vídeo desde la CDN de Spotify.
  Si el proveedor rechaza la consulta desde Vercel, Sonora repite la búsqueda desde el navegador.
  Vite y Vercel comparten la ruta `/api/canvas`. Para usar otro proveedor, define `CANVAS_UPSTREAM`
  en `.env.local` para Vite o en el proyecto de Vercel. El proveedor recibe `?trackId=…` y devuelve
  JSON con `canvasesList`, `data.canvasesList` o `canvasUrl`. Si no hay vídeo o falla la carga, se muestra la portada.
- **Letras**: se piden a la vez a dos fuentes y se usa la mejor:
  1. [NetEase Cloud Music](https://music.163.com) palabra a palabra (formato YRC) si la canción cuadra en nombre, artista
     y duración (±2 s). Es una API no oficial y sin clave; el navegador no puede llamarla directamente, así que pasa por
     `api/lyrics.js` (y por el propio servidor de Vite en desarrollo).
  2. [LRCLIB](https://lrclib.net), base de datos abierta, con la coincidencia exacta (nombre, álbum y duración).
  3. NetEase por frases, la búsqueda aproximada de LRCLIB y, por último, coincidencias con algo más de diferencia de
     duración (con aviso de que puede no ser esa versión).
  «¿No cuadra? Elegir otra» permite escoger a mano entre todas.
- **Sincronía**: la posición de Spotify se corrige con la mitad del tiempo de ida y vuelta de cada consulta, las pequeñas
  desviaciones se corrigen poco a poco (antes se toleraba hasta 1 s) y, si suena en el propio navegador, la posición sale
  del reproductor. Además, cada canción guarda su propio ajuste fino (± 0,25 s) desde el panel de la letra.

## Limitaciones de Spotify (modo desarrollo)

- La cuenta propietaria de la app en el dashboard de Spotify necesita Premium (requisito de Spotify para el modo desarrollo); la app está pensada para usuarios Premium.
- Solo se ven las canciones de playlists propias o colaborativas.
- "Top tracks" del artista, novedades y categorías ya no están disponibles: la página del artista usa la búsqueda.
