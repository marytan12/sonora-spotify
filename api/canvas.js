import { parseCanvasUrls } from '../src/canvas-response.js';
import { publicCanvasUrl, readPublicCanvas } from '../src/canvas-provider.js';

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
    const url = upstream ? new URL(upstream) : publicCanvasUrl(trackId);
    if (upstream) url.searchParams.set('trackId', trackId);
    const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!upstream && response.status === 403) {
      return send(502, { error: 'El proveedor requiere una consulta desde el navegador', publicFallback: true, canvasesList: [] });
    }
    if (!response.ok) return send(502, { error: `Servicio de Canvas: ${response.status}`, canvasesList: [] });
    const canvasesList = upstream ? parseCanvasUrls(await response.json()) : await readPublicCanvas(response);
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
