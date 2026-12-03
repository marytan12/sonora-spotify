export function publicCanvasUrl(trackId) {
  const url = new URL('https://www.canvasdownloader.com/canvas');
  url.searchParams.set('link', `spotify:track:${trackId}`);
  return url;
}

export async function readPublicCanvas(response) {
  if (!response.ok) throw new Error(`Canvas HTTP ${response.status}`);
  // La fuente pública devuelve una página de resultado y el vídeo sigue en la CDN de Spotify.
  const html = await response.text();
  const video = html.match(/<video\b[^>]*>[\s\S]*?<\/video>/i)?.[0];
  const src = video?.match(/<source\b[^>]*\ssrc="(https:\/\/canvaz\.scdn\.co\/[^"\s]+\.mp4)"[^>]*>/i)?.[1];
  if (src) return [{ canvasUrl: src }];
  if (/class="error__Secondary">This track doesn't have a Canvas<\/h3>/i.test(html)) return [];
  // La fuente también puede listar un Canvas estático. Sonora reproduce los vídeos.
  if (/<img\b[^>]*\ssrc="https:\/\/canvaz\.scdn\.co\/[^"\s]+\.(?:jpe?g|png)"/i.test(html)) return [];
  throw new Error('Respuesta de Canvas desconocida');
}
