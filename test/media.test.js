import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCanvasUrls } from '../src/canvas-response.js';
import { activeLineAt, parseLrc } from '../src/lyrics.js';
import { analyze, recentHeading } from '../src/summary.js';

test('Canvas vacío es válido, una respuesta inválida se puede distinguir', () => {
  assert.deepEqual(parseCanvasUrls({ canvasesList: [] }), []);
  assert.deepEqual(parseCanvasUrls({ data: { canvasUrl: null } }), []);
  assert.throws(() => parseCanvasUrls({ error: true }));
  assert.throws(() => parseCanvasUrls({ canvasesList: [{ canvasUrl: 'http://example.test/video' }] }));
});

test('la letra se sincroniza al avanzar y retroceder, incluso antes de la primera frase', () => {
  const lines = parseLrc('[00:02.00]Primera\n[00:04.25]Segunda\n[00:08.00]Tercera');
  const positions = [0, 2000, 8000, 4250, 4249, 1999, 12_000];
  assert.deepEqual(positions.map((position) => activeLineAt(lines, position)), [-1, 0, 2, 1, 0, -1, 2]);
  assert.equal(activeLineAt([], 1000), -1);
});

test('el resumen cuenta la muestra real de escuchas independientemente de los tops', () => {
  const track = { id: 'song', name: 'Canción' };
  const result = analyze([], [], [
    { track, played_at: new Date(2026, 11, 1, 10).toISOString() },
    { track, played_at: new Date(2026, 11, 2, 10).toISOString() },
  ]);
  assert.equal(recentHeading(result.recentCount), 'Últimas 2 escuchas');
  assert.equal(recentHeading(1), 'Última escucha');
  assert.equal(result.onRepeat.n, 2);
  assert.equal(result.topMoment.key, 'mañana');
});
