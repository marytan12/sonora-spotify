export function parseCanvasUrls(payload) {
  if (!payload || payload.error || payload.ok === false || payload.success === false) {
    throw new Error('Respuesta de Canvas no válida');
  }
  const data = payload.data ?? payload;
  if (data.canvasUrl === null && data.canvasesList === undefined) return [];
  const entries = Array.isArray(data.canvasesList) ? data.canvasesList : [data];
  const canvases = entries.flatMap((entry) => {
    if (typeof entry?.canvasUrl !== 'string') return [];
    try {
      const url = new URL(entry.canvasUrl);
      return url.protocol === 'https:' ? [{ canvasUrl: url.href }] : [];
    } catch {
      return [];
    }
  });
  if (entries.length && !canvases.length) throw new Error('URL de Canvas no válida');
  return canvases;
}
