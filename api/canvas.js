import { parseCanvasUrls } from '../src/canvas-response.js';

const publicProvider = 'https://www.canvasdownloader.com/canvas';

async function lookupCanvas(trackId, upstream) {
  const url = new URL(upstream || publicProvider);
  if (upstream) url.searchParams.set('trackId', trackId);
  else url.searchParams.set('link', `spotify:track:${trackId}`);
  const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!response.ok) {
    console.warn('Canvas: HTTP del proveedor', response.status);
    throw new Error('Error del proveedor de Canvas');
  }

  if (upstream) return parseCanvasUrls(await response.json());

  // La fuente pública devuelve una página de resultado y el vídeo sigue en la CDN de Spotify.
  const html = await response.text();
  const video = html.match(/<video\b[^>]*>[\s\S]*?<\/video>/i)?.[0];
  const src = video?.match(/<source\b[^>]*\ssrc="(https:\/\/canvaz\.scdn\.co\/[^"\s]+\.mp4)"[^>]*>/i)?.[1];
  if (src) return [{ canvasUrl: src }];
  if (/class="error__Secondary">This track doesn't have a Canvas<\/h3>/i.test(html)) return [];
  // La fuente también puede listar un Canvas estático. Sonora reproduce los vídeos.
  if (/<img\b[^>]*\ssrc="https:\/\/canvaz\.scdn\.co\/[^"\s]+\.(?:jpe?g|png)"/i.test(html)) return [];
  console.warn('Canvas: página de resultado desconocida');
  throw new Error('Respuesta de Canvas desconocida');
}

export async function serveCanvas(req, res, upstream) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const send = (status, data) => {
    res.statusCode = status;
    res.end(JSON.stringify(data));
  };
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return send(405, { error: 'Método no permitido', canvasesList: [] });
  }
  const trackId = new URL(req.url, 'http://localhost').searchParams.get('trackId');
  if (!/^[A-Za-z0-9]{22}$/.test(trackId ?? '')) {
    return send(400, { error: 'trackId no válido', canvasesList: [] });
  }
  try {
    const canvasesList = await lookupCanvas(trackId, upstream);
    res.setHeader('Cache-Control', canvasesList.length ? 's-maxage=3600' : 's-maxage=60');
    return send(200, { canvasesList });
  } catch (error) {
    console.warn('Canvas: fallo de consulta', upstream ? 'personalizado' : 'público', error.name, error.cause?.code);
    return send(502, { error: 'Servicio de Canvas no disponible', canvasesList: [] });
  }
}

export default function handler(req, res) {
  return serveCanvas(req, res, process.env.CANVAS_UPSTREAM?.trim());
}
