import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { serveCanvas } from './api/canvas.js';
import { lookupLyrics, parseQuery } from './api/_netease.js';

// En desarrollo, /api/lyrics la responde este mismo servidor con el código de api/lyrics.js
const devLyrics = {
  name: 'sonora-dev-lyrics',
  configureServer(server) {
    server.middlewares.use('/api/lyrics', async (req, res) => {
      const q = parseQuery(Object.fromEntries(new URL(req.url, 'http://x').searchParams));
      res.setHeader('Content-Type', 'application/json');
      if (!q) {
        res.statusCode = 400;
        return res.end('{"found":false}');
      }
      try {
        res.end(JSON.stringify(await lookupLyrics(q)));
      } catch {
        res.statusCode = 502;
        res.end('{"found":false}');
      }
    });
  },
};

function localCanvas(upstream) {
  const install = ({ middlewares }) => {
    middlewares.use('/api/canvas', (req, res) => serveCanvas(req, res, upstream));
  };
  return { name: 'sonora-local-canvas', configureServer: install, configurePreviewServer: install };
}

// Spotify no acepta "localhost" como redirect URI: usamos 127.0.0.1
export default defineConfig(({ mode }) => ({
  plugins: [react(), devLyrics, localCanvas(loadEnv(mode, process.cwd(), 'CANVAS_').CANVAS_UPSTREAM?.trim())],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  preview: { host: '127.0.0.1', port: 5173, strictPort: true },
}));
