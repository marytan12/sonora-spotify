import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

let client;
let stored;
let version = 0;

const expired = { access_token: 'old', refresh_token: 'refresh', expires_at: 0 };
const active = () => ({ ...expired, expires_at: Date.now() + 180_000 });
const token = { access_token: 'new', expires_in: 3600 };
const json = (body, status = 200, headers) => Response.json(body, { status, headers });

globalThis.window = { location: { origin: 'http://127.0.0.1:5173' } };
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: () => stored,
    setItem: (_key, value) => { stored = value; },
    removeItem: () => { stored = null; },
  },
});

beforeEach(async () => {
  stored = null;
  client = await import(`../src/spotify.js?test=${version++}`);
});

test('una renovación simultánea comparte la petición y conserva el refresh token', async (t) => {
  stored = JSON.stringify(expired);
  const fetch = t.mock.method(globalThis, 'fetch', async () => json(token));
  assert.deepEqual(await Promise.all([client.getToken(), client.getToken()]), ['new', 'new']);
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(JSON.parse(stored).refresh_token, 'refresh');
  assert.equal(await client.getToken(), 'new');
  assert.equal(fetch.mock.callCount(), 1);
});

test('un fallo temporal al renovar conserva la sesión y permite reintentar', async (t) => {
  stored = JSON.stringify(expired);
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Sin conexión'); });
  await assert.rejects(client.getToken(), /Sin conexión/);
  assert.ok(client.isLoggedIn());
  fetch.mock.mockImplementation(async () => json(token));
  assert.equal(await client.getToken(), 'new');
});

test('invalid_grant termina una sesión revocada', async (t) => {
  stored = JSON.stringify(expired);
  t.mock.method(globalThis, 'fetch', async () => json({ error: 'invalid_grant' }, 400));
  await assert.rejects(client.getToken(), { code: 'invalid_grant' });
  assert.equal(client.isLoggedIn(), false);
});

test('un 401 renueva y reenvía la petición una vez con el token nuevo', async (t) => {
  stored = JSON.stringify(active());
  const seen = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (typeof url === 'string') return json(token);
    seen.push(options.headers.Authorization);
    return seen.length === 1 ? json({}, 401) : json({ ok: true });
  });
  assert.deepEqual(await client.api('/me'), { ok: true });
  assert.deepEqual(seen, ['Bearer old', 'Bearer new']);
});

test('un 429 temporal reintenta y conserva la petición original', async (t) => {
  stored = JSON.stringify(active());
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.searchParams.get('device_id'), 'player');
    assert.equal(options.method, 'PUT');
    assert.equal(options.body, '{"position_ms":2500}');
    return ++calls === 1
      ? json({}, 429, { 'Retry-After': '0.001' })
      : new Response(null, { status: 204 });
  });
  const result = await client.api('/me/player/play', { method: 'PUT', query: { device_id: 'player' }, body: { position_ms: 2500 } });
  assert.equal(result, null);
  assert.equal(calls, 2);
});

test('los 429 temporales se detienen tras dos reintentos', async (t) => {
  stored = JSON.stringify(active());
  const fetch = t.mock.method(globalThis, 'fetch', async () => json({}, 429, { 'Retry-After': '0.001' }));
  await assert.rejects(client.api('/me'), { status: 429, reason: 'RATE_LIMITED' });
  assert.equal(fetch.mock.callCount(), 3);
});

test('un Retry-After largo se comparte con otros endpoints sin enviarlos', async (t) => {
  stored = JSON.stringify(active());
  const fetch = t.mock.method(globalThis, 'fetch', async () => json({}, 429, { 'Retry-After': '30' }));
  await assert.rejects(client.api('/me'), { status: 429, reason: 'RATE_LIMITED' });
  await assert.rejects(client.api('/search'), { status: 429, reason: 'RATE_LIMITED' });
  assert.equal(fetch.mock.callCount(), 1);
});

test('la cuota agotada pausa operaciones afines sin bloquear funciones independientes', async (t) => {
  stored = JSON.stringify(active());
  const fetch = t.mock.method(globalThis, 'fetch', async (url) => url.pathname.includes('/player')
    ? json({ error: { reason: 'QUOTA_EXCEEDED' } }, 429)
    : json({ ok: true }));
  await assert.rejects(client.api('/me/player'), { status: 429, reason: 'QUOTA_EXCEEDED' });
  await assert.rejects(client.api('/me/player/queue'), { status: 429, reason: 'QUOTA_EXCEEDED' });
  assert.deepEqual(await client.api('/search'), { ok: true });
  assert.equal(fetch.mock.callCount(), 2);
});
