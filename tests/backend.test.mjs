import test, { beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import { DatabaseSync } from 'node:sqlite';
import { registerHooks } from 'node:module';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { createHmac } from 'node:crypto';
import ts from 'typescript';

// Execute the real route handlers and Drizzle SQL. Only the hosted identity and
// D1 transport are replaced; every test starts with the generated migrations.
const root = fileURLToPath(new URL('..', import.meta.url));
const identities = new AsyncLocalStorage();
const objects = new Map();
// v40: settings are environment variables now.
const env = process.env;
env.ADMIN_SETUP_KEY = 'test-only-owner-key-not-a-deployed-secret'; env.CAMERA_INGEST_KEY = 'test-only-camera-key-not-a-deployed-secret';
delete env.DATABASE_URL; delete env.BLOB_READ_WRITE_TOKEN; delete env.VERCEL;
env.SESSION_SECRET = 'test-only-session-secret-not-deployed'; env.ADMIN_PASSWORD = 'test-only-password-not-deployed';
globalThis.__adBackendTest = { env, headers: () => identities.getStore() ?? new Headers() };
registerHooks({
  resolve(specifier, context, nextResolve) {
    const mocks = {
      'cloudflare:workers': 'export const env = globalThis.__adBackendTest.env;',
      'next/headers': 'export async function headers() { return globalThis.__adBackendTest.headers(); }',
      'next/navigation': 'export function redirect(path) { throw new Error(`REDIRECT:${path}`); }',
    };
    if (mocks[specifier]) return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
    if (specifier.startsWith('.') && context.parentURL?.startsWith('file:')) {
      const candidate = fileURLToPath(new URL(specifier, context.parentURL));
      for (const filename of [candidate + '.ts', candidate + '/index.ts']) {
        if (existsSync(filename)) return { url: pathToFileURL(filename).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith('file:') && url.includes('/app/data/') && url.endsWith('.json')) {
      return { format: 'module', source: `export default ${readFileSync(fileURLToPath(url), 'utf8')};`, shortCircuit: true };
    }
    if (url.startsWith('file:') && url.endsWith('.ts') && !url.includes('/node_modules/')) {
      const source = ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
      }).outputText;
      return { format: 'module', source, shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

// v40: the database is Postgres. Each test gets a blank PGlite (Postgres in this process) with the migrations in drizzle/.
const { PGlite } = await import('@electric-sql/pglite');
const dbModule = await import('../db/index.ts');
const storageModule = await import('../app/lib/storage.ts');
const pg = new PGlite();
dbModule.setTestDb(dbModule.pgliteDb(pg));
const placeholders = text => { let n = 0; return text.replace(/\?/g, () => `$${++n}`); };
const plain = row => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, typeof value === 'bigint' ? Number(value) : value]));
const rows = async (text, ...params) => (await pg.query(placeholders(text), params)).rows.map(plain);
const one = async (text, ...params) => (await rows(text, ...params))[0];
let bucket;
beforeEach(async () => {
  await pg.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await pg.exec(dbModule.migrationScript(path.join(root, 'drizzle')));
  env.ADMIN_SETUP_KEY = 'test-only-owner-key-not-a-deployed-secret';
  env.CAMERA_INGEST_KEY = 'test-only-camera-key-not-a-deployed-secret';
  delete env.ADMIN_OWNER_EMAIL;
  objects.clear();
  bucket = { async put(key, body) { objects.set(key, new Uint8Array(await body.arrayBuffer())); }, async get(key) { const bytes = objects.get(key); return bytes ? { body: bytes.slice() } : null; }, async delete(key) { objects.delete(key); }, async head(key) { const bytes = objects.get(key); return bytes ? { size: bytes.length } : null; } };
  storageModule.setTestBucket(bucket);
});
after(() => pg.close());

const domain = await import('../app/lib/domain.ts');
const uploadValidation = await import('../app/lib/uploads.ts');
const fileRoute = await import('../app/api/files/[id]/route.ts');
const mediaRoute = await import('../app/api/media/[id]/route.ts');
const routes = {};
for (const name of ['me', 'sites', 'shortlist', 'proposals', 'traffic', 'cameras', 'ingest', 'admin/claim', 'uploads', 'documents', 'enquiries', 'admin/inventory/import', 'inventory/public', 'marketplace/sites', 'marketplace/config', 'marketplace/context', 'marketplace/stations', 'bookings', 'admin/availability', 'admin/settings', 'admin/site-meta', 'admin/context', 'admin/export']) {
  routes[name] = await import(`../app/api/${name}/route.ts`);
}
// v40: a signed-in test user carries the signed session cookie, made here independently of app/chatgpt-auth.ts.
const sessionFor = (user, email = `${user}@test.invalid`, expires = Date.now() + 3600000) => {
  const payload = Buffer.from(JSON.stringify({ u: user, e: email, x: expires })).toString('base64url');
  return `${payload}.${createHmac('sha256', env.SESSION_SECRET).update(payload).digest('base64url')}`;
};
const userHeaders = user => user ? new Headers({ cookie: `ad_session=${sessionFor(user)}` }) : new Headers();
async function call(name, method = 'GET', user = null, payload, options = {}) {
  const headers = new Headers({ 'content-type': 'application/json', origin: 'https://ad.test', ...options.headers });
  const request = new Request(`https://ad.test/api/${name}${options.query ?? ''}`, { method, headers, ...(payload === undefined ? {} : { body: JSON.stringify(payload) }) });
  return identities.run(userHeaders(user), async () => {
    const response = await routes[name][method](request);
    return { status: response.status, body: await response.json() };
  });
}
async function owner() {
  const response = await call('admin/claim', 'POST', 'owner', { key: env.ADMIN_SETUP_KEY });
  assert.equal(response.status, 200);
}
const validSite = { name: 'Test inventory', city: 'Navi Mumbai', address: 'Test road', lat: 19.0, lng: 73.0, width: 40, height: 20, elevation: 15, facing: 'North', format: 'digital', status: 'available' };
async function camera() {
  await owner();
  const created = await call('sites', 'POST', 'owner', validSite);
  assert.equal(created.status, 201);
  const response = await call('cameras', 'POST', 'owner', { siteId: created.body.site.id, name: 'Road A', externalId: 'edge-001' });
  assert.equal(response.status, 201);
  return response.body.camera;
}
function observation(extra = {}) {
  const start = Math.floor(Date.now() / 60000) * 60000 - 60000;
  return { eventId: 'event-001', cameraExternalId: 'edge-001', direction: 'northbound', intervalStart: new Date(start).toISOString(), intervalEnd: new Date(start + 60000).toISOString(), counts: { car: 4, motorcycle: 2, bus: 0, truck: 1, auto_rickshaw: 1, bicycle: 0, other: 0 }, ...extra };
}
const ingest = payload => call('ingest', 'POST', null, payload, { headers: { authorization: `Bearer ${env.CAMERA_INGEST_KEY}` } });

test('all private reads and human mutations require identity; client role cannot self-escalate', async () => {
  assert.deepEqual((await call('me')).body, { user: null, role: null });
  for (const name of ['sites', 'shortlist', 'proposals', 'traffic']) assert.equal((await call(name)).status, 401, name);
  for (const [name, payload] of [['sites', validSite], ['cameras', {}], ['shortlist', {}], ['proposals', {}], ['admin/claim', { key: env.ADMIN_SETUP_KEY }]]) {
    assert.equal((await call(name, 'POST', null, payload)).status, 401, name);
  }
  assert.equal((await call('me', 'GET', 'visitor')).body.role, 'client');
  assert.equal((await call('sites', 'POST', 'visitor', { ...validSite, role: 'admin' })).status, 403);
  assert.equal((await call('sites', 'PUT', 'visitor', { id: 'missing', name: 'Attempt' })).status, 403);
  assert.equal((await call('cameras', 'POST', 'visitor', {})).status, 403);
  assert.equal((await one('SELECT count(*) AS n FROM admin_owner')).n, 0);
});

test('owner claim requires configured secret and concurrent claims grant one singleton owner', async () => {
  delete env.ADMIN_SETUP_KEY;
  assert.equal((await call('admin/claim', 'POST', 'alice', { key: 'a-long-but-unconfigured-key' })).status, 503);
  env.ADMIN_SETUP_KEY = 'test-only-owner-key-not-a-deployed-secret';
  assert.equal((await call('admin/claim', 'POST', 'alice', { key: 'a-long-but-incorrect-setup-key' })).status, 403);
  const results = await Promise.all(['alice', 'bob'].map(user => call('admin/claim', 'POST', user, { key: env.ADMIN_SETUP_KEY })));
  assert.deepEqual(results.map(result => result.status).sort(), [200, 409]);
  const row = (await one('SELECT * FROM admin_owner'));
  assert.equal(row.id, 1);
  assert.equal((await call('me', 'GET', row.user_id)).body.role, 'admin');
  await assert.rejects(one('INSERT INTO admin_owner(id,user_id,created_at) VALUES(2,?,?)', 'charlie', new Date().toISOString()), /check constraint/);
});

test('catalogue examples remain explicit examples and do not create inventory database rows', async () => {
  const response = await call('sites', 'GET', 'alice');
  assert.equal(response.status, 200);
  assert.equal(response.body.sites.length, 6);
  assert.ok(response.body.sites.every(site => site.isDemo === true && site.id.startsWith('demo-')));
  assert.equal((await one('SELECT count(*) AS n FROM sites')).n, 0);
  await owner();
  const created = await call('sites', 'POST', 'owner', validSite);
  assert.equal(created.status, 201);
  assert.equal(created.body.site.isDemo, false);
  assert.equal((await call('sites', 'GET', 'alice')).body.sites.length, 1);
  assert.equal((await call('sites', 'GET', 'alice', undefined, { query: '?examples=1' })).body.sites.length, 7);
  await call('sites', 'PUT', 'owner', { id: created.body.site.id, status: 'inactive' });
  assert.ok((await call('sites', 'GET', 'alice')).body.sites.every(site => site.id !== created.body.site.id));
});

test('shortlists and proposals are isolated by authenticated user, including deletions', async () => {
  const siteId = (await call('sites', 'GET', 'alice')).body.sites[0].id;
  assert.equal((await call('shortlist', 'POST', 'alice', { siteId, selected: true })).status, 200);
  assert.deepEqual((await call('shortlist', 'GET', 'bob')).body.siteIds, []);
  await call('shortlist', 'POST', 'bob', { siteId, selected: false });
  assert.deepEqual((await call('shortlist', 'GET', 'alice')).body.siteIds, [siteId]);
  assert.equal((await call('shortlist', 'POST', 'bob', { siteId, selected: true, userId: 'alice' })).status, 400);
  const proposal = { title: 'Launch', company: 'Example', startDate: '2027-01-01', endDate: '2027-01-31', budget: 100000, message: 'Test request', siteIds: [siteId] };
  assert.equal((await call('proposals', 'POST', 'alice', proposal)).status, 201);
  const own = await call('proposals', 'GET', 'alice');
  assert.equal(own.body.proposals.length, 1);
  assert.equal('userId' in own.body.proposals[0], false);
  assert.deepEqual((await call('proposals', 'GET', 'bob')).body.proposals, []);
  assert.equal((await call('proposals', 'POST', 'bob', { ...proposal, userId: 'alice' })).status, 400);
});

test('no measurements remain null and disconnected; measured zeros remain explicit zeros', async () => {
  const empty = await call('traffic', 'GET', 'alice');
  assert.equal(empty.body.totals, null);
  assert.equal(empty.body.updatedAt, null);
  assert.equal(empty.body.connected, false);
  assert.deepEqual(empty.body.buckets, []);
  await camera();
  const disconnected = await call('traffic', 'GET', 'alice');
  assert.equal(disconnected.body.totals, null);
  assert.equal(disconnected.body.cameras[0].status, 'disconnected');
  const zeroCounts = Object.fromEntries(domain.vehicleClasses.map(key => [key, 0]));
  assert.equal((await ingest(observation({ counts: zeroCounts }))).status, 201);
  const measured = await call('traffic', 'GET', 'alice');
  assert.deepEqual(measured.body.totals, { ...zeroCounts, total: 0 });
  assert.equal(measured.body.connected, true);
  assert.equal(measured.body.metric, 'vehicle_passages');
  assert.equal(measured.body.buckets.length, 1);
});

test('ingest rejects absent credentials, unknown cameras and invalid counts/intervals', async () => {
  assert.equal((await call('ingest', 'POST', null, observation())).status, 401);
  assert.equal((await call('ingest', 'POST', null, observation(), { headers: { authorization: 'Bearer incorrect' } })).status, 401);
  assert.equal((await ingest(observation())).status, 404);
  await camera();
  const valid = observation();
  for (const invalid of [
    { ...valid, counts: { ...valid.counts, car: -1 } },
    { ...valid, counts: { ...valid.counts, motorcycle: 1.5 } },
    { ...valid, counts: { car: 2, motorcycle: 1 } },
    { ...valid, counts: { ...valid.counts, car: 100001 } },
    { ...valid, intervalEnd: valid.intervalStart },
    { ...valid, intervalEnd: new Date(Date.parse(valid.intervalStart) + 30000).toISOString() },
    { ...valid, intervalStart: '2020-01-01T00:00:00Z', intervalEnd: '2020-01-01T00:01:00Z' },
    { ...valid, intervalStart: new Date(Date.now() + 3600000).toISOString(), intervalEnd: new Date(Date.now() + 3610000).toISOString() },
    { ...valid, intervalStart: valid.intervalStart.replace(':00.000Z', ':30.000Z'), intervalEnd: valid.intervalEnd.replace(':00.000Z', ':30.000Z') },
  ]) assert.equal((await ingest(invalid)).status, 400, JSON.stringify(invalid));
  assert.equal((await one('SELECT count(*) AS n FROM traffic_events')).n, 0);
});

test('duplicate ingestion is idempotent and mismatched retries cannot change measured totals', async () => {
  await camera();
  const event = observation();
  assert.equal((await ingest(event)).status, 201);
  const retry = await ingest(event);
  assert.equal(retry.status, 200);
  assert.equal(retry.body.duplicate, true);
  assert.equal((await ingest({ ...event, counts: { ...event.counts, car: 99 } })).status, 409);
  assert.equal((await ingest({ ...event, eventId: 'different-id' })).status, 409);
  const response = await call('traffic', 'GET', 'alice');
  assert.equal(response.body.totals.car, 4);
  assert.equal(response.body.totals.motorcycle, 2);
  assert.equal(response.body.totals.total, 8);
  assert.equal(response.body.buckets[0].reports, 1);
  assert.equal((await one('SELECT count(*) AS n FROM traffic_events')).n, 1);
});

test('old observations never make a stale camera appear live', async () => {
  await camera();
  const start = Math.floor((Date.now() - 3600000) / 60000) * 60000;
  assert.equal((await ingest(observation({ intervalStart: new Date(start).toISOString(), intervalEnd: new Date(start + 60000).toISOString() }))).status, 201);
  const response = await call('traffic', 'GET', 'alice');
  assert.equal(response.body.connected, false);
  assert.equal(response.body.cameras[0].status, 'disconnected');
  assert.equal(response.body.totals.total, 8);
});

test('query windows include whole observations only and cannot exceed seven days', async () => {
  await camera();
  const event = observation();
  await ingest(event);
  const query = `?from=${encodeURIComponent(new Date(Date.parse(event.intervalStart) + 1000).toISOString())}&to=${encodeURIComponent(event.intervalEnd)}`;
  const partial = await call('traffic', 'GET', 'alice', undefined, { query });
  assert.equal(partial.body.totals, null);
  assert.deepEqual(partial.body.buckets, []);
  assert.equal((await call('traffic', 'GET', 'alice', undefined, { query: '?from=2020-01-01&to=2020-02-01' })).status, 400);
});

test('write endpoints reject cross-site browser requests and untrusted URL schemes', async () => {
  await owner();
  assert.equal((await call('sites', 'POST', 'owner', validSite, { headers: { origin: 'https://untrusted.test' } })).status, 403);
  assert.equal((await call('sites', 'POST', 'owner', validSite, { headers: { 'sec-fetch-site': 'cross-site' } })).status, 403);
  assert.equal((await call('sites', 'POST', 'owner', { ...validSite, imageUrl: 'javascript:alert(1)' })).status, 400);
  assert.equal((await call('sites', 'POST', 'owner', { ...validSite, imageUrl: '//untrusted.test/image.jpg' })).status, 400);
});


test('concurrent duplicate submissions commit only one observation', async () => {
  await camera();
  const event = observation();
  const responses = await Promise.all(Array.from({ length: 5 }, () => ingest(event)));
  assert.equal(responses.filter(response => response.status === 201).length, 1);
  assert.equal(responses.filter(response => response.status === 200 && response.body.duplicate).length, 4);
  assert.equal((await one('SELECT count(*) AS n FROM traffic_events')).n, 1);
  assert.equal((await call('traffic', 'GET', 'alice')).body.totals.total, 8);
});

test('request validation rejects oversize bodies, wrong content type and protected owner fields', async () => {
  await owner();
  assert.equal((await call('sites', 'POST', 'owner', validSite, { headers: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await call('sites', 'POST', 'owner', { ...validSite, address: 'x'.repeat(70000) })).status, 413);
  assert.equal((await call('sites', 'POST', 'owner', { ...validSite, id: 'forged-id', isDemo: true })).status, 400);
  assert.equal((await one('SELECT count(*) AS n FROM sites')).n, 0);
});

test('inactive site traffic is hidden from client reads but remains available to the administrator', async () => {
  const device = await camera();
  await ingest(observation());
  assert.equal((await call('sites', 'PUT', 'owner', { id: device.siteId, status: 'inactive' })).status, 200);
  const client = await call('traffic', 'GET', 'alice');
  assert.equal(client.body.totals, null);
  assert.deepEqual(client.body.cameras, []);
  assert.deepEqual(client.body.buckets, []);
  assert.equal((await call('traffic', 'GET', 'owner')).body.totals.total, 8);
});

test('camera registration rejects examples and duplicate external IDs with actionable errors', async () => {
  const device = await camera();
  const duplicate = await call('cameras', 'POST', 'owner', { siteId: device.siteId, name: 'Duplicate', externalId: 'edge-001' });
  assert.equal(duplicate.status, 409);
  const example = (await call('sites', 'GET', 'owner', undefined, { query: '?examples=1' })).body.sites.find(site => site.isDemo);
  const invalid = await call('cameras', 'POST', 'owner', { siteId: example.id, name: 'Example camera', externalId: 'edge-demo' });
  assert.equal(invalid.status, 400);
});


const png = new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3lYAAAAASUVORK5CYII=', 'base64'));
async function upload(user, entries = [new File([png], 'test.png', { type: 'image/png' })], extraHeaders = {}) {
  const form = new FormData();
  entries.forEach(file => form.append('file', file));
  return identities.run(userHeaders(user), async () => {
    const response = await routes.uploads.POST(new Request('https://ad.test/api/uploads', { method: 'POST', headers: { origin: 'https://ad.test', ...extraHeaders }, body: form }));
    return { status: response.status, body: await response.json() };
  });
}
async function getFile(user, id) {
  return identities.run(userHeaders(user), () => fileRoute.GET(new Request(`https://ad.test/api/files/${id}`), { params: Promise.resolve({ id }) }));
}

test('uploads require admin and files require authenticated readers; stored bytes and metadata round-trip', async () => {
  assert.equal((await upload(null)).status, 401);
  assert.equal((await upload('client')).status, 403);
  await owner();
  const saved = await upload('owner');
  assert.equal(saved.status, 201);
  assert.equal(saved.body.mimeType, 'image/png');
  assert.equal(saved.body.url, `/api/files/${saved.body.id}`);
  assert.equal(objects.size, 1);
  assert.equal((await one('SELECT uploaded_by FROM files')).uploaded_by, 'owner');
  assert.equal((await getFile(null, saved.body.id)).status, 401);
  const response = await getFile('client', saved.body.id);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/png');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('cache-control'), 'private, max-age=300');
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), png);
  assert.equal((await getFile('client', 'missing')).status, 404);
});

test('uploads reject active documents, MIME mismatches, multiple files and oversized requests', async () => {
  await owner();
  assert.equal((await upload('owner', [new File(['<svg onload="alert(1)"></svg>'], 'test.svg', { type: 'image/svg+xml' })])).status, 400);
  assert.equal((await upload('owner', [new File([png], 'test.jpg', { type: 'image/jpeg' })])).status, 400);
  assert.equal((await upload('owner', [new File([], 'test.png', { type: 'image/png' })])).status, 400);
  assert.equal((await upload('owner', [])).status, 400);
  assert.equal((await upload('owner', [new File([png], 'one.png', { type: 'image/png' }), new File([png], 'two.png', { type: 'image/png' })])).status, 400);
  assert.equal((await upload('owner', undefined, { 'content-length': String(uploadValidation.MAX_FILE_BYTES + 65537) })).status, 413);
  assert.equal((await upload('owner', undefined, { origin: 'https://untrusted.test' })).status, 403);
  assert.equal(objects.size, 0);
  assert.equal((await one('SELECT count(*) AS n FROM files')).n, 0);
});

test('binary signature validation supports intended asset types and enforces GLB version/length', () => {
  const { validateUpload, MAX_FILE_BYTES } = uploadValidation;
  assert.equal(validateUpload('photo.JPG', 'image/jpeg', new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), 4).extension, 'jpg');
  assert.equal(validateUpload('photo.png', 'image/png', png, png.length).extension, 'png');
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  assert.equal(validateUpload('photo.webp', 'image/webp', webp, webp.length).extension, 'webp');
  const jsonBytes = new TextEncoder().encode('{"asset":{"version":"2.0"}}  ');
  const glb = new Uint8Array(20 + jsonBytes.length), view = new DataView(glb.buffer);
  view.setUint32(0, 0x46546c67, true); view.setUint32(4, 2, true); view.setUint32(8, glb.length, true);
  view.setUint32(12, jsonBytes.length, true); view.setUint32(16, 0x4e4f534a, true); glb.set(jsonBytes, 20);
  assert.equal(validateUpload('scene.glb', 'model/gltf-binary', glb, glb.length).extension, 'glb');
  assert.throws(() => validateUpload('scene.glb', 'model/gltf-binary', glb, glb.length + 1), /does not match/);
  view.setUint32(4, 1, true);
  assert.throws(() => validateUpload('scene.glb', 'model/gltf-binary', glb, glb.length), /does not match/);
  assert.throws(() => validateUpload('photo.png', 'image/png', png, MAX_FILE_BYTES + 1), /25 MB/);
});


const validEnquiry = {
  name: 'Example Brand', email: 'contact@example.test', phone: '+91 98765 43210',
  service: 'hoardings', message: 'Please help us plan a four-week launch campaign.',
  privacyConsent: true, website: '',
};

test('public enquiries are saved without sign-in or outbound email; only administrators can read them', async () => {
  const originalFetch = globalThis.fetch;
  let externalRequests = 0;
  globalThis.fetch = async () => { externalRequests++; throw new Error('An enquiry must not send an external request'); };
  let result;
  try {
    result = await call('enquiries', 'POST', null, { ...validEnquiry, name: '  Example Brand  ', email: ' Contact@Example.Test ' }, { headers: { 'x-forwarded-for': '203.0.113.17' } });
  } finally { globalThis.fetch = originalFetch; }
  assert.equal(result.status, 201);
  assert.deepEqual(Object.keys(result.body).sort(), ['enquiry', 'message']);
  assert.deepEqual(Object.keys(result.body.enquiry).sort(), ['createdAt', 'id']);
  assert.match(result.body.enquiry.id, /^[0-9a-f-]{36}$/);
  assert.ok(Number.isFinite(Date.parse(result.body.enquiry.createdAt)));
  assert.match(result.body.message, /saved/i);
  assert.doesNotMatch(result.body.message, /email.*sent|sent.*email/i);
  assert.equal(externalRequests, 0);
  const row = (await one('SELECT * FROM enquiries'));
  assert.equal(row.name, 'Example Brand');
  assert.equal(row.email, 'contact@example.test');
  assert.equal(row.privacy_consent, true);
  assert.match(row.privacy_version, /^\d{4}-\d{2}-\d{2}(-r\d+)?$/);
  assert.equal(JSON.stringify(row).includes('203.0.113.17'), false);
  assert.equal((await call('enquiries')).status, 401);
  assert.equal((await call('enquiries', 'GET', 'client')).status, 403);
  await owner();
  const inbox = await call('enquiries', 'GET', 'owner');
  assert.equal(inbox.status, 200);
  assert.equal(inbox.body.enquiries.length, 1);
  assert.equal(inbox.body.enquiries[0].id, row.id);
  assert.equal(inbox.body.enquiries[0].email, row.email);
  assert.equal(inbox.body.nextCursor, null);
});

test('enquiry validation enforces contact, consent, honeypot and strict server-owned fields', async () => {
  const withoutConsent = { ...validEnquiry }; delete withoutConsent.privacyConsent;
  const invalid = [
    { ...validEnquiry, name: 'A' }, { ...validEnquiry, name: 'x'.repeat(101) },
    { ...validEnquiry, email: 'invalid-email' }, { ...validEnquiry, email: 'x'.repeat(245) + '@example.test' },
    { ...validEnquiry, phone: '123456' }, { ...validEnquiry, phone: '1'.repeat(16) },
    { ...validEnquiry, phone: 'call me tomorrow' }, { ...validEnquiry, service: 'unsupported' },
    { ...validEnquiry, message: 'x'.repeat(19) }, { ...validEnquiry, message: 'x'.repeat(3001) },
    { ...validEnquiry, privacyConsent: false }, withoutConsent,
    { ...validEnquiry, website: 'https://bot.example.test' }, { ...validEnquiry, userId: 'owner' },
    { ...validEnquiry, privacyVersion: 'forged' }, { ...validEnquiry, createdAt: '2000-01-01' },
  ];
  for (const payload of invalid) {
    assert.equal((await call('enquiries', 'POST', null, payload)).status, 400, JSON.stringify(payload).slice(0, 200));
  }
  assert.equal((await one('SELECT count(*) AS n FROM enquiries')).n, 0);
});

test('enquiries accept intended services and optional phones without inventing missing contact values', async () => {
  const phones = ['', null, undefined, '+91 98765 43210', '020-123-4567'];
  const services = ['hoardings', 'transit', 'digital', '3d-experience', 'other'];
  for (let index = 0; index < services.length; index++) {
    const response = await call('enquiries', 'POST', null, { ...validEnquiry, email: `service-${index}@example.test`, service: services[index], phone: phones[index] });
    assert.equal(response.status, 201);
  }
  const saved = (await rows('SELECT phone,service FROM enquiries ORDER BY email'));
  assert.deepEqual(saved.map(row => row.service), services);
  assert.deepEqual(saved.slice(0, 3).map(row => row.phone), [null, null, null]);
});

test('enquiry rate limits are atomic across concurrent submissions and normalized email variants', async () => {
  const variants = ['contact@example.test', 'CONTACT@EXAMPLE.TEST', ' Contact@Example.Test '];
  const results = await Promise.all(Array.from({ length: 8 }, (_, index) => call('enquiries', 'POST', null, { ...validEnquiry, email: variants[index % variants.length] })));
  assert.equal(results.filter(result => result.status === 201).length, 3);
  assert.equal(results.filter(result => result.status === 429).length, 5);
  assert.equal((await one('SELECT count(*) AS n FROM enquiries WHERE email=?', 'contact@example.test')).n, 3);
  assert.equal((await call('enquiries', 'POST', 'different-user', validEnquiry)).status, 429);
  assert.equal((await call('enquiries', 'POST', null, { ...validEnquiry, email: 'another@example.test' })).status, 201);
  await one('UPDATE enquiries SET created_at=? WHERE email=?', new Date(Date.now() - 3601000).toISOString(), 'contact@example.test');
  assert.equal((await call('enquiries', 'POST', null, validEnquiry)).status, 201);
});

test('enquiry inbox pagination has stable timestamp ties and validates cursors', async () => {
  await owner();
  const ids = [];
  for (let index = 0; index < 53; index++) {
    const response = await call('enquiries', 'POST', null, { ...validEnquiry, email: `pagination-${index}@example.test` });
    assert.equal(response.status, 201);
    ids.push(response.body.enquiry.id);
  }
  // Force equal timestamps so the ID tie-breaker is exercised rather than incidental timing.
  await one('UPDATE enquiries SET created_at=?', '2026-11-18T00:00:00.000Z');
  const page1 = await call('enquiries', 'GET', 'owner');
  assert.equal(page1.body.enquiries.length, 50);
  assert.equal(typeof page1.body.nextCursor, 'string');
  const query = `?cursor=${encodeURIComponent(page1.body.nextCursor)}`;
  const page2 = await call('enquiries', 'GET', 'owner', undefined, { query });
  assert.equal(page2.body.enquiries.length, 3);
  assert.equal(page2.body.nextCursor, null);
  const found = [...page1.body.enquiries, ...page2.body.enquiries].map(row => row.id);
  assert.deepEqual(found, ids.sort().reverse());
  assert.equal(new Set(found).size, 53);
  assert.equal((await call('enquiries', 'GET', 'client', undefined, { query })).status, 403);
  for (const cursor of ['not-base64!', btoa(JSON.stringify({ createdAt: 'invalid', id: 'invalid' })), 'a'.repeat(301)]) {
    assert.equal((await call('enquiries', 'GET', 'owner', undefined, { query: `?cursor=${encodeURIComponent(cursor)}` })).status, 400);
  }
});

test('public enquiry endpoint enforces 16KiB bodies, JSON and same-origin browser writes', async () => {
  assert.equal((await call('enquiries', 'POST', null, { ...validEnquiry, message: 'x'.repeat(17000) })).status, 413);
  assert.equal((await call('enquiries', 'POST', null, validEnquiry, { headers: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await call('enquiries', 'POST', null, validEnquiry, { headers: { origin: 'https://untrusted.test' } })).status, 403);
  assert.equal((await call('enquiries', 'POST', null, validEnquiry, { headers: { 'sec-fetch-site': 'cross-site' } })).status, 403);
  assert.equal((await one('SELECT count(*) AS n FROM enquiries')).n, 0);
});

const sourceInventory = JSON.parse(readFileSync(path.join(root, 'app/data/inventory-source.json'), 'utf8'));
// v20: AD Media's all-media sheet. Expected figures are read from the bundled source rather than typed in.
const TOTAL = sourceInventory.sites.length;
const countSource = check => sourceInventory.sites.filter(check).length;
const sourceSite = Object.fromEntries(sourceInventory.sites.map(site => [site.mediaCode, site]));
const stationDefaults = JSON.parse(readFileSync(path.join(root, 'app/data/station-defaults.json'), 'utf8')).sites;
const stationOf = site => site.station !== undefined && site.station !== null ? site.station : stationDefaults[site.mediaCode] ?? null;
const sourceStationCounts = () => { const counts = {}; for (const site of sourceInventory.sites) { const name = stationOf(site); if (name) counts[name] = (counts[name] ?? 0) + 1; } return counts; };
const formatCount = format => countSource(site => site.format === format);
const sourceTotals = (stationMedia, stationsWithMedia) => ({ media: TOTAL, static: formatCount('static'), digital: formatCount('digital'), station: formatCount('station'), transit: formatCount('transit'), activation: formatCount('activation'), street: formatCount('street'), photosAwaited: countSource(site => !site.photos.length), stationMedia, stationsWithMedia, rated: countSource(site => typeof site.rate === 'number' && site.rate >= 1), photographed: countSource(site => site.photos.length > 0) });
const usablePin = site => site.lat != null && !/conflict|withheld/.test(site.coordinateStatus);
const importPath = 'admin/inventory/import';

test('configured owner email bootstrap uses trusted identity and retains the existing singleton owner', async () => {
  env.ADMIN_OWNER_EMAIL = ' Owner@Test.Invalid ';
  assert.equal((await call('me', 'GET', 'visitor', undefined, { headers: { 'oai-authenticated-user-email': 'owner@test.invalid' } })).body.role, 'client');
  assert.equal((await one('SELECT count(*) AS n FROM admin_owner')).n, 0);
  assert.equal((await call('me', 'GET', 'owner')).body.role, 'admin');
  assert.equal((await one('SELECT user_id FROM admin_owner')).user_id, 'owner');
  env.ADMIN_OWNER_EMAIL = 'visitor@test.invalid';
  assert.equal((await call('me', 'GET', 'visitor')).body.role, 'client');
  assert.equal((await call('me', 'GET', 'owner')).body.role, 'admin');
  assert.equal((await one('SELECT count(*) AS n FROM admin_owner')).n, 1);
});

test('concurrent allowlisted identities cannot claim more than one owner or bootstrap another user ID', async () => {
  env.ADMIN_OWNER_EMAIL = 'alice@test.invalid,bob@test.invalid';
  const { getRole } = await import('../app/lib/http.ts');
  assert.equal(await identities.run(userHeaders('alice'), () => getRole('bob')), 'client');
  assert.equal((await one('SELECT count(*) AS n FROM admin_owner')).n, 0);
  const results = await Promise.all(['alice', 'bob'].map(user => call('me', 'GET', user)));
  assert.equal(results.filter(result => result.body.role === 'admin').length, 1);
  assert.equal((await one('SELECT count(*) AS n FROM admin_owner')).n, 1);
});

test('inventory import is administrator-only, source-bound and same-origin; public preview starts empty', async () => {
  assert.deepEqual((await call('inventory/public')).body, { sites: [], total: 0 });
  assert.equal((await call(importPath)).status, 401);
  assert.equal((await call(importPath, 'POST', null, {})).status, 401);
  assert.equal((await call(importPath, 'GET', 'client')).status, 403);
  assert.equal((await call(importPath, 'POST', 'client', {})).status, 403);
  await owner();
  assert.equal((await call(importPath, 'POST', 'owner', { sites: [{ mediaCode: 'INJECTED' }] })).status, 400);
  assert.equal((await call(importPath, 'POST', 'owner', {}, { headers: { origin: 'https://attacker.invalid' } })).status, 403);
  const preview = await call(importPath, 'GET', 'owner');
  assert.equal(preview.status, 200);
  assert.equal(preview.body.dataset.total, TOTAL);
  assert.equal(preview.body.dataset.photoCount, new Set(sourceInventory.sites.flatMap(site => site.photos.map(photo => photo.src))).size);
  assert.ok(preview.body.dataset.flaggedCoordinates >= 1);
  assert.match(preview.body.dataset.digest, /^[a-f0-9]{64}$/);
  assert.equal(preview.body.pendingCount, TOTAL);
  assert.equal(preview.body.existingCount, 0);
  assert.equal((await one('SELECT count(*) AS n FROM sites')).n, 0);
});

test('source inventory imports once without changing saved user data or later administrator edits', async () => {
  await owner();
  const custom = await call('sites', 'POST', 'owner', validSite);
  const siteId = custom.body.site.id;
  await call('shortlist', 'POST', 'alice', { siteId, selected: true });
  await call('proposals', 'POST', 'alice', { title: 'Keep this', company: 'Example', startDate: '2027-01-01', endDate: '2027-01-31', message: 'Existing proposal', siteIds: [siteId] });
  const original = (await one('SELECT * FROM sites WHERE id=?', siteId));
  const result = await call(importPath, 'POST', 'owner', {});
  assert.equal(result.status, 200);
  assert.equal(result.body.inserted, TOTAL);
  assert.equal(result.body.skipped, 0);
  assert.deepEqual((await one('SELECT * FROM sites WHERE id=?', siteId)), original);
  assert.deepEqual((await call('shortlist', 'GET', 'alice')).body.siteIds, [siteId]);
  assert.equal((await call('proposals', 'GET', 'alice')).body.proposals[0].title, 'Keep this');
  const importedId = 'inv-ADM-MUM-001';
  const edited = await call('sites', 'PUT', 'owner', { id: importedId, name: 'Owner corrected title', rate: 12345, status: 'booked' });
  assert.equal(edited.status, 200);
  const retry = await call(importPath, 'POST', 'owner', {});
  assert.equal(retry.body.inserted, 0);
  assert.equal(retry.body.skipped, TOTAL);
  const unchanged = (await one('SELECT * FROM sites WHERE id=?', importedId));
  assert.equal(unchanged.name, 'Owner corrected title');
  assert.equal(unchanged.rate, 12345);
  assert.equal(unchanged.status, 'booked');
  assert.equal((await one('SELECT count(*) AS n FROM inventory_imports')).n, 2);
  const preview = await call(importPath, 'GET', 'owner');
  assert.equal(preview.body.pendingCount, 0);
  assert.equal(preview.body.existingCount, TOTAL);
});

// v24: photos AD Media sends after a row was imported reach it, even when an administrator edited the row; nothing
// they have is removed.
test('a re-import adds photos that rows imported earlier do not have, without touching edits', async () => {
  await owner();
  await call(importPath, 'POST', 'owner', {});
  const code = 'STN-TNA-001', id = `inv-${code}`;
  const before = (await one('SELECT source_metadata FROM sites WHERE id=?', id));
  const meta = before.source_metadata;
  assert.ok(meta.photos.length >= 1, 'the source gives this station photos');
  // as if this row came from an import made before the photos arrived, and was edited since
  await one('UPDATE sites SET source_metadata=?, image_url=NULL, source_digest=?, rate=?, name=? WHERE id=?', JSON.stringify({ ...meta, photos: [], photoStatus: 'awaited' }), 'older', 9999, 'Owner title', id);
  const result = await call(importPath, 'POST', 'owner', {});
  assert.equal(result.status, 200);
  assert.ok(result.body.photosAdded >= meta.photos.length);
  const after = (await one('SELECT * FROM sites WHERE id=?', id)), next = after.source_metadata;
  assert.deepEqual(next.photos.map(photo => photo.url), meta.photos.map(photo => photo.url));
  assert.equal(next.photoStatus, 'supplied');
  assert.equal(after.image_url, meta.photos[0].url);
  assert.equal(after.rate, 9999); assert.equal(after.name, 'Owner title');
  // nothing more to add the second time
  assert.equal((await call(importPath, 'POST', 'owner', {})).body.photosAdded, 0);
});

// v24: places the decks list that the sheet does not are listed once, with a provisional NEW- code and no invented
// rate, availability or pin.
test('new places from the decks are listed once, without invented facts', async () => {
  const added = sourceInventory.sites.filter(site => site.mediaCode.startsWith('NEW-'));
  assert.ok(added.length >= 10);
  for (const site of added) {
    assert.equal(site.rate, undefined); assert.equal(site.availability, undefined);
    assert.ok(site.issues.includes('new-from-deck'));
    assert.ok(site.lat == null || site.coordinateStatus === 'station', site.mediaCode);
  }
  const places = sourceInventory.sites.map(site => `${site.address}|${site.width}x${site.height}|${site.lighting}`);
  assert.equal(new Set(places).size, places.length, 'no place, size and lighting is listed twice');
});

test('concurrent inventory imports preserve code uniqueness and insert exactly the source row count', async () => {
  await owner();
  const results = await Promise.all([call(importPath, 'POST', 'owner', {}), call(importPath, 'POST', 'owner', {})]);
  assert.ok(results.every(result => result.status === 200));
  assert.equal(results.reduce((sum, result) => sum + result.body.inserted, 0), TOTAL);
  assert.equal((await one('SELECT count(*) AS n FROM sites')).n, TOTAL);
  assert.equal((await one('SELECT count(DISTINCT media_code) AS n FROM sites')).n, TOTAL);
});

test('imported measurements, photos and provenance preserve unknowns and suppress the contradictory Vashi pin', async () => {
  await owner();
  await call(importPath, 'POST', 'owner', {});
  const response = await call('sites', 'GET', 'alice');
  assert.equal(response.body.sites.length, TOTAL);
  assert.equal(response.body.sites.filter(site => site.format === 'digital').length, formatCount('digital'));
  assert.equal(response.body.sites.reduce((sum, site) => sum + site.quantity, 0), sourceInventory.sites.reduce((sum, site) => sum + (Number.isFinite(site.quantity) && site.quantity >= 1 && site.quantity <= 10000 ? site.quantity : 0), 0));
  for (const site of response.body.sites) {
    const source = sourceSite[site.mediaCode];
    assert.equal(site.isDemo, false);
    // Rate and availability are the sheet's, dated the day it was supplied; nothing beyond it is assumed.
    assert.equal(site.status, source.availability?.status ?? 'unconfirmed', site.mediaCode);
    assert.equal(site.rate, source.rate ?? null, site.mediaCode);
    assert.equal(site.elevation, null);
    assert.equal(site.facing, null);
    assert.equal(site.modelUrl, null);
    assert.equal(site.dimensionUnit, ['inferred_ft', 'ft'].includes(source.dimensionUnit) ? 'ft' : null, site.mediaCode);
    assert.equal(site.dimensionUnitInferred, source.dimensionUnit === 'inferred_ft', site.mediaCode);
    if (site.mediaCode.startsWith('NEW-')) { // v24: listed by a deck, not the sheet: the deck slide is its record
      assert.equal(site.sourceReference.deckOnly, true); assert.equal(site.sourceReference.row, null);
      assert.ok(site.sourceReference.brochures.length >= 1 && site.sourceReference.brochures.every(item => item.slide > 0), site.mediaCode);
    } else {
      assert.ok(site.sourceReference.row > 0);
      assert.ok(Object.keys(site.sourceReference.cells).length >= 10, site.mediaCode);
    }
    assert.equal('sourceMetadata' in site, false);
    for (const photo of site.photos) {
      assert.ok(existsSync(path.join(root, 'public', photo.url)), photo.url);
      assert.ok(existsSync(path.join(root, 'public', photo.thumb)), photo.thumb);
      assert.ok(photo.sourceSlide > 0);
    }
  }
  assert.equal(response.body.sites.filter(site => site.photos.length === 0).length, countSource(site => !site.photos.length));
  assert.ok(response.body.sites.filter(site => site.photos.length === 0).every(site => site.imageUrl === null));
  const vashi = response.body.sites.find(site => site.mediaCode === 'ADM-VS-003');
  assert.equal(vashi.coordinateStatus, 'needs_review');
  assert.equal(vashi.lat, null); assert.equal(vashi.lng, null);
  assert.equal(vashi.sourceLat, 18.9769893); assert.equal(vashi.sourceLng, 72.8335107);
  assert.match(vashi.coordinateNotes, /Byculla/);
  assert.ok(decodeURIComponent(vashi.mapUrl).includes('Vashi'));
  assert.equal(vashi.mapUrl.includes('18.9769893'), false);
  assert.equal(vashi.quantity, 2);
  const parel = response.body.sites.find(site => site.mediaCode === 'ADM-MUM-002');
  assert.equal(parel.coordinateStatus, 'provided');
  assert.equal(parel.mapMode, 'address_search');
  assert.equal(typeof parel.lat, 'number');
  assert.match(parel.coordinateNotes, /landmark|hotel/i);
  assert.match(decodeURIComponent(parel.mapUrl), /Lalbaug/);
  assert.equal(response.body.sites.find(site => site.mediaCode === 'ADM-MUM-001').slotSeconds, 10);
  assert.equal(response.body.sites.find(site => site.mediaCode === 'ADM-MUM-001').loopSeconds, 60);
  assert.equal(response.body.sites.find(site => site.mediaCode === 'ADM-DG-001').resolution, null);
});

test('public inventory exposes only six featured photo/location summaries and no sensitive full-record fields', async () => {
  await owner();
  await call(importPath, 'POST', 'owner', {});
  const response = await call('inventory/public');
  assert.equal(response.status, 200);
  assert.equal(response.body.total, TOTAL);
  assert.equal(response.body.sites.length, 6);
  assert.deepEqual(response.body.sites.map(site => site.mediaCode), sourceInventory.featuredMediaCodes);
  for (const site of response.body.sites) {
    assert.deepEqual(Object.keys(site).sort(), ['area', 'city', 'format', 'imageUrl', 'mediaCode', 'name', 'photos']);
    for (const photo of site.photos) assert.deepEqual(Object.keys(photo).sort(), ['caption', 'thumb', 'url']);
  }
  await call('sites', 'PUT', 'owner', { id: `inv-${sourceInventory.featuredMediaCodes[0]}`, status: 'inactive' });
  const updated = await call('inventory/public');
  assert.equal(updated.body.total, TOTAL - 1);
  assert.equal(updated.body.sites.some(site => site.mediaCode === sourceInventory.featuredMediaCodes[0]), false);
});

test('nullable site fields can be omitted or explicitly unknown without fabricating dimensions or coordinates', async () => {
  await owner();
  const minimal = { name: 'Pending survey', city: 'Mumbai', address: 'Awaiting confirmed location', format: 'other', status: 'unconfirmed' };
  const result = await call('sites', 'POST', 'owner', minimal);
  assert.equal(result.status, 201);
  for (const key of ['lat', 'lng', 'width', 'height', 'elevation', 'facing', 'rate']) assert.equal(result.body.site[key], null);
  assert.equal(result.body.site.coordinateStatus, 'missing');
  assert.equal((await call('sites', 'PUT', 'owner', { id: result.body.site.id, facing: null, lat: null, lng: null })).status, 200);
});

// v40: the SQLite (D1) migrations are kept in drizzle-sqlite/ for databases made before the move to Postgres.
test('inventory schema migration preserves existing locations, camera foreign keys and user-owned rows', () => {
  const previous = new DatabaseSync(':memory:');
  try {
    previous.exec('PRAGMA foreign_keys=ON');
    const migrations = readdirSync(path.join(root, 'drizzle-sqlite')).filter(file => file.endsWith('.sql')).sort();
    for (const filename of migrations.filter(name => name < '0003')) previous.exec(readFileSync(path.join(root, 'drizzle-sqlite', filename), 'utf8'));
    previous.exec(`INSERT INTO sites(id,name,city,address,lat,lng,width,height,elevation,facing,format,status,created_at,updated_at) VALUES('saved-site','Saved','Mumbai','Road',19,73,40,20,10,'North','static','available','2026-01-01','2026-01-01');
      INSERT INTO cameras(id,site_id,name,external_id,created_at) VALUES('saved-camera','saved-site','Camera','saved-edge','2026-01-01');
      INSERT INTO shortlist(user_id,site_id,created_at) VALUES('alice','saved-site','2026-01-01');
      INSERT INTO proposals(id,user_id,title,company,start_date,end_date,message,site_ids,created_at) VALUES('saved-proposal','alice','Saved proposal','Company','2027-01-01','2027-01-31','','["saved-site"]','2026-01-01');`);
    const original = previous.prepare('SELECT * FROM sites').get();
    previous.exec('BEGIN');
    previous.exec(readFileSync(path.join(root, 'drizzle-sqlite/0003_shocking_famine.sql'), 'utf8'));
    previous.exec('COMMIT');
    assert.deepEqual(previous.prepare('PRAGMA foreign_key_check').all(), []);
    const current = previous.prepare('SELECT * FROM sites').get();
    for (const [key, value] of Object.entries(original)) assert.equal(current[key], value);
    assert.equal(current.media_code, null);
    assert.equal(current.source_metadata, null);
    assert.equal(previous.prepare('SELECT site_id FROM cameras').get().site_id, 'saved-site');
    assert.equal(previous.prepare('SELECT site_id FROM shortlist').get().site_id, 'saved-site');
    assert.equal(previous.prepare('SELECT title FROM proposals').get().title, 'Saved proposal');
  } finally { previous.close(); }
});

// A small uncompressed ZIP with valid local headers and a central directory;
// no fixture depends on the uploaded commercial source documents being present.
function workbookZip(extraNames = []) {
  const encoder = new TextEncoder();
  const names = ['[Content_Types].xml', 'xl/workbook.xml', ...extraNames];
  const chunks = [], entries = [];
  let localOffset = 0;
  for (const name of names) {
    const filename = encoder.encode(name), data = encoder.encode('<xml/>');
    const header = new Uint8Array(30 + filename.length + data.length), view = new DataView(header.buffer);
    view.setUint32(0, 0x04034b50, true); view.setUint16(4, 20, true);
    view.setUint32(18, data.length, true); view.setUint32(22, data.length, true);
    view.setUint16(26, filename.length, true); header.set(filename, 30); header.set(data, 30 + filename.length);
    chunks.push(header); entries.push({ filename, data, localOffset }); localOffset += header.length;
  }
  const directory = [];
  for (const { filename, data, localOffset } of entries) {
    const header = new Uint8Array(46 + filename.length), view = new DataView(header.buffer);
    view.setUint32(0, 0x02014b50, true); view.setUint16(4, 20, true); view.setUint16(6, 20, true);
    view.setUint32(20, data.length, true); view.setUint32(24, data.length, true);
    view.setUint16(28, filename.length, true); view.setUint32(42, localOffset, true); header.set(filename, 46);
    directory.push(header);
  }
  const directorySize = directory.reduce((sum, chunk) => sum + chunk.length, 0);
  const end = new Uint8Array(22), view = new DataView(end.buffer);
  view.setUint32(0, 0x06054b50, true); view.setUint16(8, names.length, true); view.setUint16(10, names.length, true);
  view.setUint32(12, directorySize, true); view.setUint32(16, localOffset, true);
  return new Uint8Array(Buffer.concat([...chunks, ...directory, end]));
}

test('document listing and downloads require sign-in while document uploads require the administrator', async () => {
  const pdf = new TextEncoder().encode('%PDF-1.7\n1 0 obj<</Type/Catalog>>endobj\n%%EOF');
  const workbook = workbookZip();
  const pdfFile = () => new File([pdf], 'Catalogue.pdf', { type: 'application/pdf' });
  assert.equal((await call('documents')).status, 401);
  assert.equal((await upload(null, [pdfFile()])).status, 401);
  assert.equal((await upload('client', [pdfFile()])).status, 403);
  assert.deepEqual((await call('documents', 'GET', 'client')).body, { documents: [] });
  await owner();
  const pdfSaved = await upload('owner', [pdfFile()]);
  const xlsxSaved = await upload('owner', [new File([workbook], 'Inventory.xlsx', { type: uploadValidation.XLSX_MIME })]);
  assert.equal(pdfSaved.status, 201); assert.equal(xlsxSaved.status, 201);
  await upload('owner'); // Images must not appear as source documents.
  const response = await call('documents', 'GET', 'client');
  assert.equal(response.body.documents.length, 2);
  assert.deepEqual(new Set(response.body.documents.map(doc => doc.id)), new Set([pdfSaved.body.id, xlsxSaved.body.id]));
  for (const document of response.body.documents) {
    assert.deepEqual(Object.keys(document).sort(), ['id', 'mimeType', 'name', 'size', 'url']);
    assert.equal(document.url, `/api/files/${document.id}`);
    assert.equal((await getFile(null, document.id)).status, 401);
    const download = await getFile('client', document.id);
    assert.equal(download.status, 200);
    assert.match(download.headers.get('content-disposition'), /^attachment; filename="/);
    assert.equal(download.headers.get('content-type'), document.mimeType);
    assert.equal(download.headers.get('x-content-type-options'), 'nosniff');
    assert.match(download.headers.get('cache-control'), /^private/);
    const expected = document.id === pdfSaved.body.id ? pdf : workbook;
    assert.deepEqual(new Uint8Array(await download.arrayBuffer()), expected);
  }
});

test('XLSX uploads reject broken directories, encrypted entries and macro/active embedded content', async () => {
  await owner();
  const valid = workbookZip();
  const malformed = [new Uint8Array([0x50, 0x4b, 0x03, 0x04]), valid.slice(0, -1), workbookZip(['xl/vbaProject.bin']), workbookZip(['xl/activeX/activeX1.bin']), workbookZip(['xl/embeddings/book.bin'])];
  const encrypted = valid.slice(), eocd = new DataView(encrypted.buffer, encrypted.length - 22);
  new DataView(encrypted.buffer).setUint16(eocd.getUint32(16, true) + 8, 1, true);
  malformed.push(encrypted);
  for (const bytes of malformed) {
    const response = await upload('owner', [new File([bytes], 'Unsafe.xlsx', { type: uploadValidation.XLSX_MIME })]);
    assert.equal(response.status, 400);
  }
  assert.equal((await upload('owner', [new File([valid], 'Wrong.xlsm', { type: uploadValidation.XLSX_MIME })])).status, 400);
  assert.equal((await upload('owner', [new File([valid], 'Wrong.xlsx', { type: 'application/zip' })])).status, 400);
  assert.equal(objects.size, 0);
  assert.equal((await one('SELECT count(*) AS n FROM files')).n, 0);
});

// Optional integration fixture: run with AD_MEDIA_TEST_WORKBOOK=/path/to/source.xlsx.
// Keeping the upload outside the test tree avoids distributing original client documents.
const suppliedWorkbook = process.env.AD_MEDIA_TEST_WORKBOOK;
test('supplied original inventory workbook is accepted and downloaded byte-for-byte', { skip: !suppliedWorkbook }, async () => {
  await owner();
  const original = readFileSync(suppliedWorkbook);
  const response = await upload('owner', [new File([original], path.basename(suppliedWorkbook), { type: uploadValidation.XLSX_MIME })]);
  assert.equal(response.status, 201);
  const download = await getFile('client', response.body.id);
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), original);
});


// ---------------------------------------------------------------------------
// Marketplace (v11)
// ---------------------------------------------------------------------------
const isoDay = offset => new Date(Date.now() + 5.5 * 3600000 + offset * 86400000).toISOString().slice(0, 10);
async function imported() { await owner(); assert.equal((await call(importPath, 'POST', 'owner', {})).status, 200); }
const bookingFor = (siteIds, extra = {}) => ({ name: 'Campaign planner', company: 'Example Brands', email: 'planner@example.invalid', phone: '', startDate: isoDay(10), endDate: isoDay(40), siteIds, message: 'Launch campaign', privacyConsent: true, website: '', ...extra });
async function getMedia(id) { return mediaRoute.GET(new Request(`https://ad.test/api/media/${id}`), { params: Promise.resolve({ id }) }); }
const sampleContext = (lat, lng) => ({ v: 1, origin: { lat, lng }, radius: 300, fetchedAt: new Date().toISOString(), source: 'openstreetmap',
  roads: [{ k: 'primary', w: 14, n: 'Test Road', o: false, p: [-120, 0, 0, 0, 140, 6] }],
  buildings: [{ h: 18, e: true, p: [20, 20, 40, 20, 40, 45, 20, 45] }], rails: [] });

test('marketplace catalogue is public, complete and free of private source fields; unknowns stay unknown', async () => {
  assert.deepEqual((await call('marketplace/sites')).body.sites, []);
  await imported();
  const response = await call('marketplace/sites');
  assert.equal(response.status, 200);
  assert.equal(response.body.total, TOTAL);
  const allowed = ['address', 'area', 'availabilityVerifiedAt', 'blocks', 'city', 'coordinateStatus', 'coordinatesVerifiedAt', 'dimensionUnit', 'dimensionUnitInferred', 'elevation', 'facing', 'format', 'hasSourceRecord', 'headingDeg', 'height', 'id', 'lat', 'lighting', 'lng', 'loopSeconds', 'mapMode', 'mapUrl', 'mediaCode', 'mediaType', 'name', 'photoStatus', 'photos', 'quantity', 'railLines', 'rate', 'rateVerifiedAt', 'resolution', 'sheet', 'slotSeconds', 'station', 'stationSource', 'status', 'totalAreaSqft', 'traffic', 'updatedAt', 'width'];
  for (const site of response.body.sites) {
    assert.deepEqual(Object.keys(site).sort(), allowed);
    const source = sourceSite[site.mediaCode], asOf = source.availability?.asOf ?? null;
    assert.equal(site.rate, source.rate ?? null); assert.equal(site.rateVerifiedAt, source.rate != null ? asOf : null);
    assert.equal(site.status, source.availability?.status ?? 'unconfirmed');
    assert.equal(site.availabilityVerifiedAt, source.availability && source.availability.status !== 'unconfirmed' ? asOf : null); assert.equal(site.coordinatesVerifiedAt, null);
    assert.equal(site.photoStatus, site.photos.length ? 'supplied' : 'awaited');
    assert.equal(site.headingDeg, null); assert.equal(site.elevation, null); assert.equal(site.facing, null);
    assert.deepEqual(site.blocks, []);
    for (const photo of site.photos) {
      assert.ok(existsSync(path.join(root, 'public', photo.url)), photo.url);
      for (const key of Object.keys(photo)) assert.ok(['url', 'thumb', 'caption', 'quad', 'quadStatus'].includes(key), key);
      if (photo.quad) { assert.equal(photo.quad.length, 4); assert.ok(['draft', 'confirmed'].includes(photo.quadStatus)); }
    }
  }
  const text = JSON.stringify(response.body);
  for (const secret of ['sourceReference', 'sourceMetadata', 'sourceIssues', 'sourceDigest', 'sourceLat', 'coordinateNotes', 'cells']) assert.equal(text.includes(secret), false, secret);
  const vashi = response.body.sites.find(site => site.mediaCode === 'ADM-VS-003');
  assert.equal(vashi.lat, null); assert.equal(vashi.lng, null); assert.equal(vashi.coordinateStatus, 'needs_review');
  assert.equal(text.includes('18.9769893,72.8335107'), false);
  assert.equal(response.body.sites.filter(site => site.lat !== null).length, countSource(usablePin));
});

test('administrator pricing, availability and verification dates reach the public catalogue; inactive sites disappear', async () => {
  await imported();
  const id = 'inv-ADM-MUM-001', today = isoDay(0);
  assert.equal((await call('sites', 'PUT', 'visitor', { id, rate: 1 })).status, 403);
  assert.equal((await call('sites', 'PUT', 'owner', { id, rate: 450000, rateVerifiedAt: today, status: 'available', availabilityVerifiedAt: today, headingDeg: 135 })).status, 200);
  assert.equal((await call('sites', 'PUT', 'owner', { id, headingDeg: 400 })).status, 400);
  assert.equal((await call('sites', 'PUT', 'owner', { id, rateVerifiedAt: '2026-02-30' })).status, 400);
  let site = (await call('marketplace/sites')).body.sites.find(item => item.id === id);
  assert.equal(site.rate, 450000); assert.equal(site.rateVerifiedAt, today);
  assert.equal(site.status, 'available'); assert.equal(site.availabilityVerifiedAt, today); assert.equal(site.headingDeg, 135);
  // A verification date without a rate must not present a null rate as verified.
  await call('sites', 'PUT', 'owner', { id, rate: null });
  site = (await call('marketplace/sites')).body.sites.find(item => item.id === id);
  assert.equal(site.rate, null); assert.equal(site.rateVerifiedAt, null);
  await call('sites', 'PUT', 'owner', { id, status: 'inactive' });
  assert.equal((await call('marketplace/sites')).body.sites.some(item => item.id === id), false);
  assert.equal((await call('marketplace/sites')).body.total, TOTAL - 1);
});

test('an administrator-verified pin replaces a withheld source pin, and only then', async () => {
  await imported();
  const id = 'inv-ADM-VS-003';
  await call('sites', 'PUT', 'owner', { id, lat: 19.0771, lng: 72.9986 });
  let vashi = (await call('marketplace/sites')).body.sites.find(site => site.id === id);
  assert.equal(vashi.lat, null); assert.equal(vashi.coordinateStatus, 'needs_review');
  await call('sites', 'PUT', 'owner', { id, coordinatesVerifiedAt: isoDay(0) });
  vashi = (await call('marketplace/sites')).body.sites.find(site => site.id === id);
  assert.equal(vashi.lat, 19.0771); assert.equal(vashi.coordinateStatus, 'verified'); assert.equal(vashi.mapMode, 'pin'); assert.equal(vashi.coordinatesVerifiedAt, isoDay(0));
  assert.ok(vashi.mapUrl.includes('19.0771'));
});

test('a confirmation date stops vouching for a price, status or pin once that value changes', async () => {
  await imported();
  const id = 'inv-ADM-MUM-003', day = isoDay(0);
  const confirmed = await call('sites', 'PUT', 'owner', { id, rate: 300000, rateVerifiedAt: day, status: 'available', availabilityVerifiedAt: day, coordinatesVerifiedAt: day });
  assert.equal(confirmed.status, 200); assert.equal(confirmed.body.site.coordinateStatus, 'verified');
  // Edits that leave the confirmed values alone keep their dates.
  let site = (await call('sites', 'PUT', 'owner', { id, facing: 'Towards the station', rate: 300000, status: 'available' })).body.site;
  assert.equal(site.rateVerifiedAt, day); assert.equal(site.availabilityVerifiedAt, day); assert.equal(site.coordinatesVerifiedAt, day);
  // The older record editor sends the new value without a date: the old date must go.
  site = (await call('sites', 'PUT', 'owner', { id, rate: 325000 })).body.site;
  assert.equal(site.rate, 325000); assert.equal(site.rateVerifiedAt, null); assert.equal(site.availabilityVerifiedAt, day);
  site = (await call('sites', 'PUT', 'owner', { id, status: 'booked' })).body.site;
  assert.equal(site.availabilityVerifiedAt, null);
  site = (await call('sites', 'PUT', 'owner', { id, lat: site.lat + 0.0005, lng: site.lng })).body.site;
  assert.equal(site.coordinatesVerifiedAt, null); assert.notEqual(site.coordinateStatus, 'verified');
  // Changing a value and confirming it in the same request keeps the new date.
  site = (await call('sites', 'PUT', 'owner', { id, rate: 350000, rateVerifiedAt: day })).body.site;
  assert.equal(site.rateVerifiedAt, day);
  const published = (await call('marketplace/sites')).body.sites.find(item => item.id === id);
  assert.equal(published.rate, 350000); assert.equal(published.rateVerifiedAt, day); assert.equal(published.status, 'booked'); assert.equal(published.availabilityVerifiedAt, null);
  assert.equal((await call('sites', 'PUT', 'owner', { id: 'missing-site', rate: 1 })).status, 404);
});

test('availability calendar is administrator-only; the public sees dates and kind but never notes or past entries', async () => {
  await imported();
  const siteId = 'inv-ADM-SW-001';
  const block = { siteId, startDate: isoDay(5), endDate: isoDay(20), kind: 'booked', note: 'Confidential client name' };
  assert.equal((await call('admin/availability')).status, 401);
  assert.equal((await call('admin/availability', 'POST', 'visitor', block)).status, 403);
  assert.equal((await call('admin/availability', 'POST', 'owner', { ...block, endDate: isoDay(1) })).status, 400);
  assert.equal((await call('admin/availability', 'POST', 'owner', { ...block, kind: 'sold' })).status, 400);
  assert.equal((await call('admin/availability', 'POST', 'owner', { ...block, siteId: 'missing' })).status, 404);
  assert.equal((await call('admin/availability', 'POST', 'owner', block, { headers: { origin: 'https://attacker.invalid' } })).status, 403);
  const created = await call('admin/availability', 'POST', 'owner', block);
  assert.equal(created.status, 201);
  assert.equal((await call('admin/availability', 'POST', 'owner', { siteId, startDate: isoDay(-60), endDate: isoDay(-30), kind: 'maintenance' })).status, 201);
  const site = (await call('marketplace/sites')).body.sites.find(item => item.id === siteId);
  assert.deepEqual(site.blocks, [{ start: block.startDate, end: block.endDate, kind: 'booked' }]);
  assert.equal(JSON.stringify(site).includes('Confidential'), false);
  assert.equal((await call('admin/availability', 'GET', 'owner', undefined, { query: `?siteId=${siteId}` })).body.blocks.length, 2);
  assert.equal((await call('admin/availability', 'DELETE', 'visitor', undefined, { query: `?id=${created.body.block.id}` })).status, 403);
  assert.equal((await call('admin/availability', 'DELETE', 'owner', undefined, { query: `?id=${created.body.block.id}` })).status, 200);
  assert.equal((await call('admin/availability', 'DELETE', 'owner', undefined, { query: `?id=${created.body.block.id}` })).status, 404);
  assert.deepEqual((await call('marketplace/sites')).body.sites.find(item => item.id === siteId).blocks, []);
});

test('booking enquiries are public, validated, reference-numbered and never reserve inventory', async () => {
  await imported();
  const ids = ['inv-ADM-SW-001', 'inv-ADM-MUM-001'];
  await call('admin/availability', 'POST', 'owner', { siteId: ids[0], startDate: isoDay(15), endDate: isoDay(18), kind: 'booked', note: 'private' });
  const saved = await call('bookings', 'POST', null, bookingFor(ids));
  assert.equal(saved.status, 201);
  assert.match(saved.body.booking.reference, /^BK-\d{6}-[2-9A-HJ-NP-Z]{6}$/);
  assert.deepEqual(saved.body.booking.siteCodes, ['ADM-SW-001', 'ADM-MUM-001']);
  assert.deepEqual(saved.body.conflicts, [{ siteId: ids[0], start: isoDay(15), end: isoDay(18), kind: 'booked' }]);
  assert.equal(JSON.stringify(saved.body).includes('private'), false);
  assert.equal((await one('SELECT count(*) AS n FROM availability_blocks')).n, 1);
  assert.equal((await one("SELECT status FROM sites WHERE id = ?", ids[0])).status, sourceSite['ADM-SW-001'].availability?.status ?? 'unconfirmed');
  const row = (await one('SELECT * FROM booking_requests'));
  assert.equal(row.status, 'new'); assert.equal(row.user_id, null); assert.equal(row.privacy_consent, true);
  for (const [payload, label] of [
    [bookingFor(ids, { endDate: isoDay(5) }), 'end before start'], [bookingFor(ids, { startDate: isoDay(-10) }), 'past start'],
    [bookingFor(ids, { endDate: isoDay(900) }), 'too long'], [bookingFor([]), 'no sites'], [bookingFor([ids[0], ids[0]]), 'duplicate site'],
    [bookingFor(['demo-palm-beach']), 'concept site'], [bookingFor(['inv-NOT-REAL']), 'unknown site'],
    [bookingFor(ids, { privacyConsent: false }), 'no consent'], [bookingFor(ids, { website: 'spam' }), 'honeypot'],
    [bookingFor(ids, { email: 'not-an-email' }), 'email'], [bookingFor(ids, { status: 'confirmed' }), 'server-owned field'],
    [bookingFor(ids, { startDate: '2027-02-30' }), 'impossible date'],
  ]) assert.equal((await call('bookings', 'POST', null, payload)).status, 400, label);
  assert.equal((await call('bookings', 'POST', null, bookingFor(ids), { headers: { origin: 'https://attacker.invalid' } })).status, 403);
  await call('sites', 'PUT', 'owner', { id: ids[1], status: 'inactive' });
  assert.equal((await call('bookings', 'POST', null, bookingFor(ids, { email: 'second@example.invalid' }))).status, 400);
  assert.equal((await one('SELECT count(*) AS n FROM booking_requests')).n, 1);
});

test('booking enquiry rate limit is atomic per email; the inbox and status pipeline are administrator-only', async () => {
  await imported();
  const ids = ['inv-ADM-SW-001'];
  const results = await Promise.all(Array.from({ length: 6 }, () => call('bookings', 'POST', null, bookingFor(ids, { email: 'Burst@Example.invalid' }))));
  assert.deepEqual(results.map(result => result.status).sort(), [201, 201, 201, 429, 429, 429]);
  assert.equal(new Set(results.filter(result => result.status === 201).map(result => result.body.booking.reference)).size, 3);
  assert.equal((await call('bookings', 'POST', 'client', bookingFor(ids, { email: 'signed-in@example.invalid' }))).status, 201);
  assert.equal((await one("SELECT user_id FROM booking_requests WHERE email = 'signed-in@example.invalid'")).user_id, 'client');
  assert.equal((await call('bookings')).status, 401);
  assert.equal((await call('bookings', 'GET', 'client')).status, 403);
  const inbox = await call('bookings', 'GET', 'owner');
  assert.equal(inbox.status, 200); assert.equal(inbox.body.bookings.length, 4); assert.equal(inbox.body.nextCursor, null);
  const target = inbox.body.bookings[0];
  assert.equal((await call('bookings', 'PUT', 'client', { id: target.id, status: 'confirmed' })).status, 403);
  assert.equal((await call('bookings', 'PUT', 'owner', { id: target.id, status: 'won' })).status, 400);
  assert.equal((await call('bookings', 'PUT', 'owner', { id: target.id })).status, 400);
  const updated = await call('bookings', 'PUT', 'owner', { id: target.id, status: 'quoted', adminNote: 'Sent rate card' });
  assert.equal(updated.status, 200); assert.equal(updated.body.booking.status, 'quoted'); assert.equal(updated.body.booking.adminNote, 'Sent rate card');
  assert.equal((await call('bookings', 'PUT', 'owner', { id: crypto.randomUUID(), status: 'closed' })).status, 404);
});

test('marketplace settings are administrator-only and the public configuration reveals only what was configured', async () => {
  const initial = await call('marketplace/config');
  assert.equal(initial.status, 200);
  assert.equal(initial.body.map.googleMapsKey, null); assert.equal(initial.body.map.googleMapId, null);
  assert.equal(initial.body.map.styleUrl, 'https://tiles.openfreemap.org/styles/dark');
  // v32: with no number saved, the public configuration offers AD Media's contact number (confirmed on WhatsApp, 30 Nov 2026).
  assert.equal(initial.body.whatsapp, '919920374688'); assert.equal(initial.body.context.visitorFetch, true);
  assert.equal((await call('admin/settings')).status, 401);
  assert.equal((await call('admin/settings', 'PUT', 'client', { whatsappNumber: '919820000000' })).status, 403);
  await owner();
  for (const bad of [{ whatsappNumber: '+91 98200 00000' }, { googleMapsKey: 'short' }, { mapStyleUrl: 'http://insecure.example/style.json' }, { mapStyleUrl: 'javascript:alert(1)' }, { role: 'admin' }]) {
    assert.equal((await call('admin/settings', 'PUT', 'owner', bad)).status, 400, JSON.stringify(bad));
  }
  const key = 'AIzaSyTESTONLY_not-a-real-key_0123456789';
  const saved = await call('admin/settings', 'PUT', 'owner', { googleMapsKey: key, googleMapId: 'demo_map', whatsappNumber: '919820000000' });
  assert.equal(saved.status, 200); assert.equal(saved.body.settings.googleMapsKey, key); assert.equal(saved.body.runtimeGoogleKey, false);
  // A later partial save keeps earlier values.
  assert.equal((await call('admin/settings', 'PUT', 'owner', { visitorContextFetch: false })).body.settings.whatsappNumber, '919820000000');
  const config = (await call('marketplace/config')).body;
  assert.equal(config.map.googleMapsKey, key); assert.equal(config.map.googleMapId, 'demo_map');
  assert.equal(config.whatsapp, '919820000000'); assert.equal(config.context.visitorFetch, false);
  assert.equal((await call('admin/settings', 'PUT', 'owner', { googleMapsKey: null, whatsappNumber: null })).status, 200);
  assert.equal((await call('marketplace/config')).body.whatsapp, '919920374688');
  env.GOOGLE_MAPS_BROWSER_KEY = 'AIzaSyRUNTIME_test-only-not-real_0123456';
  try {
    assert.equal((await call('marketplace/config')).body.map.googleMapsKey, env.GOOGLE_MAPS_BROWSER_KEY);
    assert.equal((await call('admin/settings', 'GET', 'owner')).body.runtimeGoogleKey, true);
    assert.equal(JSON.stringify((await call('admin/settings', 'GET', 'owner')).body).includes(env.GOOGLE_MAPS_BROWSER_KEY), false);
  } finally { delete env.GOOGLE_MAPS_BROWSER_KEY; }
});

test('photograph corner marks and specifications are administrator edits that keep source provenance', async () => {
  await imported();
  const siteId = 'inv-ADM-SW-001';
  const before = (await call('sites', 'GET', 'owner')).body.sites.find(site => site.id === siteId);
  const quad = [[0.37, 0.24], [0.62, 0.25], [0.61, 0.58], [0.37, 0.57]];
  const photos = before.photos.map(photo => ({ url: photo.url, thumb: photo.thumb, quad, quadStatus: 'confirmed' }));
  assert.equal((await call('admin/site-meta', 'PUT', 'visitor', { siteId, photos })).status, 403);
  assert.equal((await call('admin/site-meta', 'PUT', 'owner', { siteId })).status, 400);
  assert.equal((await call('admin/site-meta', 'PUT', 'owner', { siteId, photos: [{ url: 'javascript:alert(1)' }] })).status, 400);
  assert.equal((await call('admin/site-meta', 'PUT', 'owner', { siteId, photos: [{ ...photos[0], quad: [[0, 0], [1, 0], [1, 1]] }] })).status, 400);
  assert.equal((await call('admin/site-meta', 'PUT', 'owner', { siteId, photos: [{ ...photos[0], quad: [[0, 0], [9, 0], [1, 1], [0, 1]] }] })).status, 400);
  assert.equal((await call('admin/site-meta', 'PUT', 'owner', { siteId, photos: [photos[0], photos[0]] })).status, 400);
  assert.equal((await call('admin/site-meta', 'PUT', 'owner', { siteId: 'missing', photos })).status, 404);
  const saved = await call('admin/site-meta', 'PUT', 'owner', { siteId, photos, details: { lighting: 'front_lit', dimensionUnitConfirmed: true } });
  assert.equal(saved.status, 200);
  assert.deepEqual(saved.body.site.photos[0].quad, quad);
  assert.equal(saved.body.site.photos[0].sourceSlide, before.photos[0].sourceSlide);
  assert.equal(saved.body.site.photos[0].sourceFile, before.photos[0].sourceFile);
  assert.equal(saved.body.site.dimensionUnitInferred, false);
  assert.equal(saved.body.site.totalAreaSqft, before.totalAreaSqft);
  assert.ok(saved.body.site.sourceReference.row > 0);
  const published = (await call('marketplace/sites')).body.sites.find(site => site.id === siteId);
  assert.deepEqual(published.photos[0].quad, quad); assert.equal(published.photos[0].quadStatus, 'confirmed');
  assert.equal(published.dimensionUnitInferred, false);
  // Details-only edits keep the confirmed marks; clearing them brings the bundled draft back; "off" removes the mockup entirely.
  await call('admin/site-meta', 'PUT', 'owner', { siteId, details: { traffic: 'MT' } });
  assert.equal((await call('marketplace/sites')).body.sites.find(site => site.id === siteId).photos[0].quadStatus, 'confirmed');
  const cleared = await call('admin/site-meta', 'PUT', 'owner', { siteId, photos: before.photos.map(photo => ({ url: photo.url, quad: null })) });
  assert.equal(cleared.status, 200); assert.equal(cleared.body.site.photos[0].quad, undefined);
  const bundled = (await call('marketplace/sites')).body.sites.find(site => site.id === siteId).photos[0];
  assert.equal(bundled.quadStatus, 'draft'); assert.equal(bundled.quad.length, 4); assert.notDeepEqual(bundled.quad, quad);
  const off = await call('admin/site-meta', 'PUT', 'owner', { siteId, photos: before.photos.map(photo => ({ url: photo.url, quadStatus: 'off' })) });
  assert.equal(off.status, 200); assert.equal(off.body.site.photos[0].quadStatus, 'off');
  const hidden = (await call('marketplace/sites')).body.sites.find(site => site.id === siteId).photos[0];
  assert.equal(hidden.quad, undefined); assert.equal(hidden.quadStatus, undefined);
  await call('admin/site-meta', 'PUT', 'owner', { siteId, details: { traffic: 'ET' } });
  assert.equal((await call('marketplace/sites')).body.sites.find(site => site.id === siteId).photos[0].quad, undefined, 'a later edit must not switch the mockup back on');
  // A hand-added location gains photographs without pretending to have a workbook record.
  const manual = await call('sites', 'POST', 'owner', validSite);
  const attached = await call('admin/site-meta', 'PUT', 'owner', { siteId: manual.body.site.id, photos: [{ url: 'https://images.example.invalid/site.jpg', caption: 'Front view' }], details: { area: 'Belapur', quantity: 1 } });
  assert.equal(attached.status, 200);
  assert.equal(attached.body.site.sourceReference, null); assert.equal(attached.body.site.imageUrl, 'https://images.example.invalid/site.jpg');
  assert.equal(attached.body.site.area, 'Belapur'); assert.equal(attached.body.site.totalAreaSqft, null);
  assert.equal(attached.body.site.photos[0].sourceFile, 'Administrator upload');
});

test('uploaded photographs become public only while attached to a listed site; other files stay private', async () => {
  await owner();
  const image = await upload('owner');
  const pdf = await upload('owner', [new File(['%PDF-1.7\n'], 'rates.pdf', { type: 'application/pdf' })]);
  assert.equal(image.status, 201); assert.equal(pdf.status, 201);
  assert.equal((await getMedia(image.body.id)).status, 404);
  const site = await call('sites', 'POST', 'owner', { ...validSite, imageUrl: image.body.url });
  const served = await getMedia(image.body.id);
  assert.equal(served.status, 200);
  assert.equal(served.headers.get('content-type'), 'image/png'); assert.equal(served.headers.get('cache-control'), 'public, max-age=3600');
  assert.deepEqual(new Uint8Array(await served.arrayBuffer()), png);
  assert.equal((await call('marketplace/sites')).body.sites[0].photos[0].url, `/api/media/${image.body.id}`);
  // Documents are never public, even if a site record points at one.
  await call('sites', 'PUT', 'owner', { id: site.body.site.id, modelUrl: pdf.body.url });
  assert.equal((await getMedia(pdf.body.id)).status, 404);
  assert.equal((await getMedia('missing')).status, 404); assert.equal((await getMedia('../etc/passwd')).status, 404);
  await call('sites', 'PUT', 'owner', { id: site.body.site.id, status: 'inactive' });
  assert.equal((await getMedia(image.body.id)).status, 404);
  // Gallery photographs stored in the site record are public too.
  await call('sites', 'PUT', 'owner', { id: site.body.site.id, status: 'available', imageUrl: null });
  assert.equal((await getMedia(image.body.id)).status, 404);
  await call('admin/site-meta', 'PUT', 'owner', { siteId: site.body.site.id, photos: [{ url: image.body.url }] });
  assert.equal((await getMedia(image.body.id)).status, 200);
});

test('3D context is saved only by the administrator, only for a listed pin, and served per site code', async () => {
  await imported();
  const lat = 19.02040929028363, lng = 73.02066472558464; // source pin shared by ADM-SW-001 and ADM-SW-002
  const payload = sampleContext(lat, lng);
  assert.equal((await call('marketplace/context', 'GET', null, undefined, { query: '?code=ADM-SW-001' })).status, 404);
  assert.equal((await call('marketplace/context', 'GET', null, undefined, { query: '?code=../x' })).status, 400);
  assert.equal((await call('admin/context')).status, 401);
  assert.equal((await call('admin/context', 'PUT', 'visitor', { lat, lng, payload })).status, 403);
  assert.equal((await call('admin/context', 'PUT', 'owner', { lat: 12.5, lng: 77.5, payload: sampleContext(12.5, 77.5) })).status, 400);
  assert.equal((await call('admin/context', 'PUT', 'owner', { lat, lng, payload: sampleContext(18.9, 72.8) })).status, 400);
  assert.equal((await call('admin/context', 'PUT', 'owner', { lat, lng, payload: { ...payload, roads: [{ k: 'primary', w: 14, p: [0, 0, 99999, 0] }] } })).status, 400);
  assert.equal((await call('admin/context', 'PUT', 'owner', { lat, lng, payload: { ...payload, script: '<script>' } })).status, 400);
  const saved = await call('admin/context', 'PUT', 'owner', { lat, lng, payload });
  assert.equal(saved.status, 200); assert.equal(saved.body.saved.roads, 1); assert.equal(saved.body.saved.buildings, 1);
  for (const code of ['ADM-SW-001', 'ADM-SW-002', 'inv-ADM-SW-001']) {
    const served = await call('marketplace/context', 'GET', null, undefined, { query: `?code=${code}` });
    assert.equal(served.status, 200, code); assert.deepEqual(served.body, payload);
  }
  assert.equal((await call('marketplace/context', 'GET', null, undefined, { query: '?code=ADM-VS-003' })).status, 404);
  const status = await call('admin/context', 'GET', 'owner');
  assert.equal(status.body.pins.length, new Set(sourceInventory.sites.filter(usablePin).map(site => `${site.lat},${site.lng}`)).size);
  const pin = status.body.pins.find(item => item.codes.includes('ADM-SW-001'));
  assert.deepEqual(pin.codes.sort(), ['ADM-SW-001', 'ADM-SW-002']); assert.ok(pin.saved.bytes > 100);
  assert.equal(status.body.pins.filter(item => item.saved).length, 1);
  assert.equal((await call('admin/context', 'PUT', 'owner', { lat, lng, payload: { ...payload, radius: 250 } })).status, 200);
  assert.equal((await one('SELECT count(*) AS n FROM site_contexts')).n, 1);
  assert.equal((await call('admin/context', 'DELETE', 'owner', undefined, { query: `?key=${pin.key}` })).status, 200);
  assert.equal((await call('marketplace/context', 'GET', null, undefined, { query: '?code=ADM-SW-001' })).status, 404);
});

test('inventory export is administrator-only CSV with spreadsheet formulas neutralised', async () => {
  await imported();
  await call('sites', 'POST', 'owner', { ...validSite, name: '=HYPERLINK("https://attacker.invalid","x")', address: 'Line one, "quoted"' });
  const fetchCsv = user => identities.run(userHeaders(user), () => routes['admin/export'].GET());
  assert.equal((await fetchCsv(null)).status, 401);
  assert.equal((await fetchCsv('client')).status, 403);
  const response = await fetchCsv('owner');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/csv/);
  assert.match(response.headers.get('content-disposition'), /attachment; filename="ad-media-inventory-\d{4}-\d{2}-\d{2}\.csv"/);
  const text = await response.text();
  const lines = text.replace(/^﻿/, '').trimEnd().split('\r\n');
  assert.equal(lines.length, TOTAL + 2);
  assert.ok(lines[0].startsWith('media_code,name,city,area,address,format'));
  assert.ok(text.includes(`"'=HYPERLINK(""https://attacker.invalid"",""x"")"`));
  assert.ok(text.includes('"Line one, ""quoted"""'));
  assert.ok(lines.some(line => line.startsWith('ADM-MUM-001,')));
});

// ---------------------------------------------------------------------------
// Stations and the campaign brief (v12)
// ---------------------------------------------------------------------------
test('station badges count listed media only: every station listing counts once, and enquiry-only stations carry no count', async () => {
  const empty = await call('marketplace/stations');
  assert.equal(empty.status, 200);
  // With no listings there is nothing to count; only the administrator's enquiry-only stations show.
  assert.deepEqual(empty.body.stations.map(station => [station.name, station.media, station.enquiryOnly]), [['Prabhadevi', 0, true], ['Dahanu Road', 0, true], ['Wadala Road', 0, true], ['Dronagiri', 0, true]]);
  assert.deepEqual(empty.body.totals, { media: 0, static: 0, digital: 0, station: 0, transit: 0, activation: 0, street: 0, photosAwaited: 0, stationMedia: 0, stationsWithMedia: 0, rated: 0, photographed: 0 });
  await imported();
  const overview = (await call('marketplace/stations')).body;
  const counts = sourceStationCounts(), listed = Object.values(counts).reduce((sum, n) => sum + n, 0);
  assert.deepEqual(overview.totals, sourceTotals(listed, Object.keys(counts).length));
  assert.deepEqual(Object.fromEntries(overview.stations.filter(station => !station.enquiryOnly).map(station => [station.name, station.media])), counts);
  // Line by line, from the city end outwards; stations beyond the suburban lines come last.
  const order = overview.stations.map(station => station.name), at = name => order.indexOf(name);
  assert.ok(at('Churchgate') === 0 && at('Dadar') < at('Virar') && at('Virar') < at('CSMT') && at('CSMT') < at('Kalyan') && at('Kalyan') < at('Chembur') && at('Panvel') < at('Airoli') && at('Airoli') < at('Dronagiri'), order.join(', '));
  assert.equal(order.at(-1), 'Pen');
  assert.deepEqual(overview.stations.filter(station => station.enquiryOnly).map(station => station.name), ['Dahanu Road', 'Wadala Road']);
  const atDadar = sourceInventory.sites.filter(site => stationOf(site) === 'Dadar');
  assert.deepEqual(overview.stations.find(station => station.name === 'Dadar'), { name: 'Dadar', local: 'दादर', lines: ['western', 'central'], media: atDadar.length, digital: atDadar.filter(site => site.format === 'digital').length, static: 0, enquiryOnly: false });
  assert.deepEqual(overview.stations.find(station => station.name === 'Dronagiri'), { name: 'Dronagiri', local: 'द्रोणागिरी', lines: ['port'], media: counts.Dronagiri, digital: 0, static: 0, enquiryOnly: false });
  // Station media from the sheet carry the sheet's station; the screens read from an address keep that reading.
  const sites = (await call('marketplace/sites')).body.sites;
  for (const site of sites.filter(item => item.stationSource === 'admin')) assert.equal(site.station, sourceSite[site.mediaCode].station, site.mediaCode);
  const tagged = sites.filter(site => site.station && site.stationSource === 'address');
  assert.equal(tagged.length, Object.keys(stationDefaults).length);
  for (const site of tagged) {
    assert.equal(site.format, 'digital', site.mediaCode); assert.equal(site.stationSource, 'address');
    assert.ok(site.address.toLowerCase().includes(site.station.toLowerCase()), site.mediaCode);
    assert.match(site.address, /station|fob/i, site.mediaCode);
  }
  // Road hoardings that mention a station only as a direction are not station media.
  for (const code of ['ADM-KL-015', 'ADM-BOI-001', 'ADM-BOI-002']) {
    const site = sites.find(item => item.mediaCode === code);
    assert.equal(site.station, null); assert.deepEqual(site.railLines, []); assert.equal(site.stationSource, null);
  }
});

test('the administrator can tag, re-tag and untag a station, and the public catalogue and export follow', async () => {
  await imported();
  const meta = (siteId, details, user = 'owner') => call('admin/site-meta', 'PUT', user, { siteId, details });
  assert.equal((await meta('inv-ADM-MUM-004', { station: 'Thane' }, 'visitor')).status, 403);
  assert.equal((await meta('inv-ADM-MUM-004', { station: '<script>alert(1)</script>' })).status, 400);
  assert.equal((await meta('inv-ADM-MUM-004', { station: 'Dadar', railLines: ['metro'] })).status, 400);
  // An explicit "not at a station" beats the bundled reading of the address.
  const cleared = await meta('inv-ADM-MUM-004', { station: null });
  assert.equal(cleared.status, 200); assert.equal(cleared.body.site.station, null); assert.deepEqual(cleared.body.site.railLines, []);
  // A known station gets its lines and the directory's spelling.
  const kalyan = await meta('inv-ADM-KL-015', { station: '  kalyan junction ' });
  assert.equal(kalyan.body.site.station, 'Kalyan'); assert.deepEqual(kalyan.body.site.railLines, ['central']); assert.equal(kalyan.body.site.stationSource, 'admin');
  // A station outside the directory keeps the lines the administrator chose, and no Marathi name is made up.
  const palghar = await meta('inv-ADM-BOI-001', { station: 'Palghar', railLines: ['western'] });
  assert.equal(palghar.body.site.station, 'Palghar'); assert.deepEqual(palghar.body.site.railLines, ['western']);
  // Editing another detail leaves the station as it was.
  assert.equal((await meta('inv-ADM-KL-015', { lighting: 'front_lit' })).body.site.station, 'Kalyan');
  const overview = (await call('marketplace/stations')).body;
  const by = Object.fromEntries(overview.stations.map(station => [station.name, station]));
  const counts = sourceStationCounts(), listed = Object.values(counts).reduce((sum, n) => sum + n, 0);
  assert.equal(by.Dadar.media, counts.Dadar - 1); assert.equal(by.Kalyan.media, counts.Kalyan + 1); assert.equal(by.Kalyan.static, 1);
  assert.deepEqual([by.Palghar.media, by.Palghar.local, by.Palghar.lines, by.Palghar.enquiryOnly], [1, null, ['western'], false]);
  assert.deepEqual(overview.totals, sourceTotals(listed + 1, Object.keys(counts).length + 1));
  const csv = (await identities.run(userHeaders('owner'), async () => (await routes['admin/export'].GET()).text())).replace(/^\uFEFF/, '').trimEnd().split('\r\n');
  assert.deepEqual(csv[0].split(',').slice(-2), ['railway_station', 'rail_lines']);
  assert.ok(csv.some(line => line.startsWith('ADM-MUM-005,') && line.endsWith(',Dadar,western / central')));
  assert.ok(csv.some(line => line.startsWith('ADM-MUM-004,') && line.endsWith(',,')));
});

test('enquiry-only stations are an administrator setting, and a station with listings is never enquiry-only', async () => {
  await imported();
  assert.equal((await call('admin/settings', 'PUT', 'visitor', { enquiryStations: [] })).status, 403);
  const invalid = [
    { enquiryStations: [{ name: 'X', lines: ['western'] }] }, { enquiryStations: [{ name: 'Palghar', lines: [] }] },
    { enquiryStations: [{ name: 'Palghar', lines: ['metro'] }] }, { enquiryStations: [{ name: 'Palghar', lines: ['western'], media: 9 }] },
    { enquiryStations: [{ name: 'Palghar <b>', lines: ['western'] }] },
    { enquiryStations: Array.from({ length: 41 }, (_, index) => ({ name: `Station ${index}`, lines: ['western'] })) },
  ];
  for (const bad of invalid) assert.equal((await call('admin/settings', 'PUT', 'owner', bad)).status, 400, JSON.stringify(bad).slice(0, 120));
  const saved = await call('admin/settings', 'PUT', 'owner', { enquiryStations: [{ name: 'Palghar', lines: ['western'] }, { name: 'Dadar', lines: ['western', 'central'] }] });
  assert.equal(saved.status, 200);
  const stations = (await call('marketplace/stations')).body.stations;
  assert.deepEqual(stations.filter(station => station.enquiryOnly).map(station => station.name), ['Palghar']);
  const dadar = stations.find(station => station.name === 'Dadar');
  assert.equal(dadar.media, sourceStationCounts().Dadar); assert.equal(dadar.enquiryOnly, false);
  // A later save of something else keeps the list; an empty list removes every enquiry-only station.
  assert.equal((await call('admin/settings', 'PUT', 'owner', { whatsappNumber: '919820000000' })).body.settings.enquiryStations.length, 2);
  assert.equal((await call('admin/settings', 'PUT', 'owner', { enquiryStations: [] })).body.settings.whatsappNumber, '919820000000');
  assert.equal((await call('marketplace/stations')).body.stations.some(station => station.enquiryOnly), false);
  assert.equal(JSON.stringify((await call('marketplace/config')).body).includes('enquiryStations'), false);
});

test('a campaign brief is optional, validated, stored as given and readable only by the administrator', async () => {
  const brief = { company: '  Example Foods ', objective: 'launch', audience: 'Office commuters, 25 to 40', areas: 'Thane, Kalyan', formats: ['digital', 'station', 'digital'], budget: '1l-5l', startDate: '2027-01-10', endDate: '2027-02-09' };
  const stored = { company: 'Example Foods', objective: 'launch', audience: 'Office commuters, 25 to 40', areas: 'Thane, Kalyan', formats: ['digital', 'station'], budget: '1l-5l', startDate: '2027-01-10', endDate: '2027-02-09' };
  assert.equal((await call('enquiries', 'POST', null, { ...validEnquiry, service: 'several', brief })).status, 201);
  const row = (await one('SELECT service, brief, message FROM enquiries'));
  assert.equal(row.service, 'several'); assert.equal(row.message, validEnquiry.message);
  assert.deepEqual(row.brief, stored);
  // No brief, an empty brief and a brief of blanks all store nothing: no field is invented.
  for (const [index, empty] of [undefined, {}, { company: '   ', audience: '', formats: [] }].entries()) {
    const email = `nobrief-${index}@example.test`;
    assert.equal((await call('enquiries', 'POST', null, { ...validEnquiry, email, ...(empty === undefined ? {} : { brief: empty }) })).status, 201);
    assert.equal((await one('SELECT brief FROM enquiries WHERE email = ?', email)).brief, null);
  }
  const invalid = [{ objective: 'world-domination' }, { formats: ['billboards'] }, { budget: '5 crore' }, { startDate: '2027-02-30' }, { startDate: '10/01/2027' },
    { startDate: '2027-02-10', endDate: '2027-02-01' }, { audience: 'x'.repeat(201) }, { company: 'x'.repeat(151) }, { notes: 'not a brief field' }];
  for (const [index, bad] of invalid.entries()) {
    assert.equal((await call('enquiries', 'POST', null, { ...validEnquiry, email: `bad-${index}@example.test`, brief: bad })).status, 400, JSON.stringify(bad));
  }
  assert.equal((await one('SELECT count(*) AS n FROM enquiries')).n, 4);
  for (const service of ['station', 'train', 'street', 'atl-btl', 'several']) {
    assert.equal((await call('enquiries', 'POST', null, { ...validEnquiry, email: `${service}@example.test`, service })).status, 201, service);
  }
  await owner();
  const inbox = (await call('enquiries', 'GET', 'owner')).body.enquiries;
  assert.deepEqual(inbox.find(item => item.email === 'contact@example.test').brief, stored);
  assert.equal(inbox.find(item => item.email === 'nobrief-0@example.test').brief, null);
});

test('an enquiry is still saved, with its brief at the top of the message, on a database without the brief column', async () => {
  await pg.exec('ALTER TABLE enquiries DROP COLUMN brief');
  const response = await call('enquiries', 'POST', null, { ...validEnquiry, service: 'station', brief: { areas: 'Dadar', formats: ['station'], budget: 'undecided' } });
  assert.equal(response.status, 201);
  const row = (await one('SELECT * FROM enquiries'));
  assert.equal(row.message, `Areas: Dadar\nFormats: Railway station media\nBudget: Not decided yet\n\n${validEnquiry.message}`);
  assert.equal(row.service, 'station'); assert.equal(row.privacy_consent, true);
  // The rate limit still counts these enquiries, and a plain enquiry is unchanged.
  assert.equal((await call('enquiries', 'POST', null, { ...validEnquiry, email: 'plain@example.test' })).status, 201);
  assert.equal((await one('SELECT message FROM enquiries WHERE email = ?', 'plain@example.test')).message, validEnquiry.message);
  // Any other database failure is still a failure, not a silent success.
  await pg.exec('DROP TABLE enquiries');
  const originalError = console.error; console.error = () => {};
  try { assert.equal((await call('enquiries', 'POST', null, { ...validEnquiry, email: 'lost@example.test' })).status, 500); }
  finally { console.error = originalError; }
});

// v39: Network admin -> Home opening (lib/hero.ts, api/admin/hero, api/hero/video/[id]).
const heroRoute = await import('../app/api/admin/hero/route.ts');
const heroUploadRoute = await import('../app/api/admin/hero/video/route.ts');
const heroVideoRoute = await import('../app/api/hero/video/[id]/route.ts');
const heroLib = await import('../app/lib/hero.ts');
const mp4 = (fill = 1) => { const bytes = new Uint8Array(64).fill(fill); bytes.set([0, 0, 0, 0x18], 0); bytes.set(Buffer.from('ftypisom'), 4); return bytes; };
async function heroCall(user, method, payload) {
  const request = new Request('https://ad.test/api/admin/hero', { method, headers: { 'content-type': 'application/json', origin: 'https://ad.test' }, ...(payload === undefined ? {} : { body: JSON.stringify(payload) }) });
  return identities.run(userHeaders(user), async () => { const response = await heroRoute[method](request); return { status: response.status, body: await response.json() }; });
}
async function heroUpload(user, file = new File([mp4()], 'opening.mp4', { type: 'video/mp4' })) {
  const form = new FormData(); form.append('file', file);
  return identities.run(userHeaders(user), async () => {
    const response = await heroUploadRoute.POST(new Request('https://ad.test/api/admin/hero/video', { method: 'POST', headers: { origin: 'https://ad.test' }, body: form }));
    return { status: response.status, body: await response.json() };
  });
}
const heroVideo = (id, headers = {}) => heroVideoRoute.GET(new Request(`https://ad.test/api/hero/video/${id}`, { headers }), { params: Promise.resolve({ id }) });

test('video validation accepts MP4 and WebM by their signatures only', () => {
  assert.deepEqual(uploadValidation.validateVideo('a.mp4', 'video/mp4', mp4(), 64), { mimeType: 'video/mp4', extension: 'mp4' });
  const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0]);
  assert.equal(uploadValidation.validateVideo('a.webm', 'video/webm', webm, 8).mimeType, 'video/webm');
  assert.throws(() => uploadValidation.validateVideo('a.mp4', 'video/mp4', png, png.length));
  assert.throws(() => uploadValidation.validateVideo('a.mov', 'video/quicktime', mp4(), 64));
  assert.throws(() => uploadValidation.validateVideo('a.webm', 'video/webm', mp4(), 64));
});

async function heroDelete(user, id) {
  return identities.run(userHeaders(user), async () => { const response = await heroRoute.DELETE(new Request(`https://ad.test/api/admin/hero?id=${id}`, { method: 'DELETE', headers: { origin: 'https://ad.test' } })); return { status: response.status, body: await response.json() }; });
}

test('home opening is administrator-only, defaults to the film and needs a real video to play one', async () => {
  assert.equal((await heroCall(null, 'GET')).status, 401);
  assert.equal((await heroCall('client', 'GET')).status, 403);
  assert.equal((await heroUpload('client')).status, 403);
  assert.deepEqual(await heroLib.heroOpening(), { mode: 'film', videoUrl: null });
  await owner();
  assert.deepEqual((await heroCall('owner', 'GET')).body.settings, { mode: 'film', current: null, videos: [] });
  assert.equal((await heroCall('owner', 'PUT', { mode: 'video', videoId: 'missing' })).status, 400);
  assert.equal((await heroCall('owner', 'PUT', { mode: 'none' })).body.settings.mode, 'none');
  assert.deepEqual(await heroLib.heroOpening(), { mode: 'none', videoUrl: null });
  assert.equal((await heroCall('owner', 'PUT', { mode: 'loud' })).status, 400);
  assert.equal((await heroUpload('owner', new File([png], 'fake.mp4', { type: 'video/mp4' }))).status, 400);
  assert.equal(objects.size, 0);
});

test('uploading adds to the library without changing the opening; saving makes it live and the film is one save away', async () => {
  await owner();
  await heroCall('owner', 'PUT', { mode: 'film' });
  const first = await heroUpload('owner');
  assert.equal(first.status, 201);
  assert.equal(first.body.settings.mode, 'film', 'an upload is not live until it is saved');
  const firstId = first.body.uploaded;
  assert.equal(first.body.videos[0].url, `/api/hero/video/${firstId}`);
  assert.deepEqual(await heroLib.heroOpening(), { mode: 'film', videoUrl: null });

  const live = await heroCall('owner', 'PUT', { mode: 'video', videoId: firstId });
  assert.equal(live.body.settings.mode, 'video');
  assert.deepEqual(await heroLib.heroOpening(), { mode: 'video', videoUrl: `/api/hero/video/${firstId}` });

  const second = await heroUpload('owner', new File([mp4(2)], 'second.mp4', { type: 'video/mp4' }));
  const secondId = second.body.uploaded;
  assert.equal(second.body.settings.current, firstId, 'the live video stays live');
  assert.deepEqual(second.body.videos.map(item => item.id), [secondId, firstId], 'and the earlier one is kept');
  assert.equal(objects.size, 2);
  assert.equal((await heroVideo(firstId)).status, 200, 'both can be previewed');

  // Back to the film, then back to the first video: nothing is lost.
  assert.equal((await heroCall('owner', 'PUT', { mode: 'film' })).body.settings.mode, 'film');
  assert.equal((await heroCall('owner', 'PUT', { mode: 'video', videoId: firstId })).body.settings.current, firstId);

  const whole = await heroVideo(secondId);
  assert.equal(whole.status, 200);
  assert.equal(whole.headers.get('content-type'), 'video/mp4');
  assert.equal(whole.headers.get('accept-ranges'), 'bytes');
  assert.deepEqual(new Uint8Array(await whole.arrayBuffer()), mp4(2));
  // The test bucket honours ranges here, as R2 does.
  const get = bucket.get;
  bucket.get = async (key, options) => { const object = await get(key); if (!object || !options?.range) return object; const { offset, length } = options.range; return { body: object.body.slice(offset, offset + length) }; };
  const part = await heroVideo(secondId, { range: 'bytes=4-11' });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get('content-range'), 'bytes 4-11/64');
  assert.equal(Buffer.from(await part.arrayBuffer()).toString(), 'ftypisom');
  assert.equal((await heroVideo(secondId, { range: 'bytes=100-' })).status, 416);

  // Removing a video that is not live leaves the opening alone; removing the live one goes back to the film.
  assert.equal((await heroDelete('owner', secondId)).body.settings.current, firstId);
  assert.equal((await heroVideo(secondId)).status, 404);
  const removed = await heroDelete('owner', firstId);
  assert.deepEqual(removed.body.settings, { mode: 'film', current: null, videos: [] });
  assert.equal(objects.size, 0);
  assert.equal((await heroDelete('owner', firstId)).status, 404);
});

test('the library keeps the last six uploads, never dropping the live one, and reads the first v39 settings', async () => {
  await owner();
  const firstId = (await heroUpload('owner')).body.uploaded;
  await heroCall('owner', 'PUT', { mode: 'video', videoId: firstId });
  for (let i = 0; i < 6; i++) await heroUpload('owner', new File([mp4(i + 3)], `v${i}.mp4`, { type: 'video/mp4' }));
  const settings = (await heroCall('owner', 'GET')).body.settings;
  assert.equal(settings.videos.length, 6);
  assert.ok(settings.videos.some(item => item.id === firstId), 'the live video is kept');
  assert.equal(objects.size, 6);
  assert.equal((await one('SELECT COUNT(*) AS n FROM files')).n, 6);

  const old = { id: 'old-video', name: 'old.mp4', size: 64, mimeType: 'video/mp4', uploadedAt: '2026-12-01T00:00:00.000Z' };
  await one("UPDATE app_settings SET value = ? WHERE key = 'hero'", JSON.stringify({ mode: 'video', video: old }));
  assert.deepEqual(await heroLib.getHeroSettings(), { mode: 'video', current: 'old-video', videos: [old] });
});

// v40: password sign-in with a signed session cookie (app/chatgpt-auth.ts, api/auth/login, api/auth/logout).
const loginRoute = await import('../app/api/auth/login/route.ts');
const logoutRoute = await import('../app/api/auth/logout/route.ts');
const login = (password, headers = {}) => loginRoute.POST(new Request('https://ad.test/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ad.test', ...headers }, body: JSON.stringify({ password }) }));
const meWith = headers => identities.run(new Headers(headers), async () => (await routes.me.GET()).json());

test('the old hosted identity headers are ignored, and a forged, altered or expired session is no one', async () => {
  assert.deepEqual(await meWith({ 'oai-authenticated-user-id': 'owner', 'oai-authenticated-user-email': 'owner@test.invalid' }), { user: null, role: null });
  const good = sessionFor('alice'), [payload, signature] = good.split('.');
  assert.equal((await meWith({ cookie: `ad_session=${good}` })).user.userId, 'alice');
  const forged = Buffer.from(JSON.stringify({ u: 'admin', e: 'alice@test.invalid', x: Date.now() + 3600000 })).toString('base64url');
  assert.equal((await meWith({ cookie: `ad_session=${forged}.${signature}` })).user, null);
  assert.equal((await meWith({ cookie: `ad_session=${payload}.${signature.slice(0, -2)}xx` })).user, null);
  assert.equal((await meWith({ cookie: `ad_session=${sessionFor('alice', 'alice@test.invalid', Date.now() - 1000)}` })).user, null);
  assert.equal((await meWith({ cookie: 'ad_session=garbage' })).user, null);
});

test('the administrator signs in with ADMIN_PASSWORD, becomes the owner, and signs out', async () => {
  const wrong = await login('not-the-password');
  assert.equal(wrong.status, 401);
  assert.equal(wrong.headers.get('set-cookie'), null);
  assert.equal((await login('test-only-password-not-deployed', { origin: 'https://attacker.invalid' })).status, 403);
  const ok = await login('test-only-password-not-deployed');
  assert.equal(ok.status, 200);
  const cookie = ok.headers.get('set-cookie');
  assert.match(cookie, /^ad_session=[\w-]+\.[\w-]+; Path=\/; HttpOnly; SameSite=Lax; Max-Age=604800; Secure$/);
  const me = await meWith({ cookie: cookie.split(';')[0] });
  assert.equal(me.user.userId, 'admin'); assert.equal(me.role, 'admin');
  assert.equal((await one('SELECT user_id FROM admin_owner')).user_id, 'admin');
  const out = await logoutRoute.GET(new Request('https://ad.test/api/auth/logout?return_to=%2F%2Fattacker.invalid'));
  assert.equal(out.status, 303); assert.equal(out.headers.get('location'), '/');
  assert.match(out.headers.get('set-cookie'), /^ad_session=; .*Max-Age=0/);
  const saved = process.env.SESSION_SECRET;
  delete process.env.SESSION_SECRET;
  try {
    assert.equal((await login('test-only-password-not-deployed')).status, 503);
    assert.equal((await meWith({ cookie: cookie.split(';')[0] })).user, null, 'no secret, no sessions');
  } finally { process.env.SESSION_SECRET = saved; }
});

// v40: files larger than Vercel's request limit are stored by the browser directly in Blob, then registered.
const blobUploadRoute = await import('../app/api/admin/blob-upload/route.ts');
const registerHero = (user, payload) => identities.run(userHeaders(user), async () => {
  const response = await heroUploadRoute.POST(new Request('https://ad.test/api/admin/hero/video', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ad.test' }, body: JSON.stringify(payload) }));
  return { status: response.status, body: await response.json() };
});

test('a directly stored video is registered only after the same checks as a form upload', async () => {
  await owner();
  const id = crypto.randomUUID(), key = `hero/${id}.mp4`;
  objects.set(key, mp4());
  assert.equal((await registerHero('alice', { key, name: 'big.mp4', mimeType: 'video/mp4' })).status, 403);
  const ok = await registerHero('owner', { key, name: 'big.mp4', mimeType: 'video/mp4' });
  assert.equal(ok.status, 201);
  assert.equal(ok.body.uploaded, id);
  assert.equal(ok.body.settings.mode, 'film', 'registering does not change the opening');
  assert.equal((await one('SELECT object_key FROM files WHERE id = ?', id)).object_key, key);
  // a name outside the allowed pattern, a missing object, and bytes that are not a video
  assert.equal((await registerHero('owner', { key: 'inventory/x.mp4', name: 'a.mp4', mimeType: 'video/mp4' })).status, 400);
  assert.equal((await registerHero('owner', { key: `hero/${crypto.randomUUID()}.mp4`, name: 'a.mp4', mimeType: 'video/mp4' })).status, 400);
  const fake = `hero/${crypto.randomUUID()}.mp4`;
  objects.set(fake, new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]));
  assert.equal((await registerHero('owner', { key: fake, name: 'a.mp4', mimeType: 'video/mp4' })).status, 400);
  assert.equal(objects.has(fake), false, 'a refused upload is removed from storage');
  const mismatch = `hero/${crypto.randomUUID()}.webm`;
  objects.set(mismatch, mp4());
  assert.equal((await registerHero('owner', { key: mismatch, name: 'a.mp4', mimeType: 'video/mp4' })).status, 400);
  assert.equal(objects.has(mismatch), false);
});

test('direct uploads are offered only to the administrator, and only with Blob storage connected', async () => {
  await owner();
  const status = user => identities.run(userHeaders(user), async () => { const response = await blobUploadRoute.GET(); return { status: response.status, body: await response.json() }; });
  assert.equal((await status(null)).status, 401);
  assert.equal((await status('alice')).status, 403);
  // v40: on this computer (no Blob, no Vercel) a form of any size works, so there is no form limit to explain.
  const local = (await status('owner')).body;
  assert.equal(local.available, false); assert.equal(local.formLimit, null); assert.match(local.reason, /BLOB_READ_WRITE_TOKEN/);
  // On Vercel without Blob, the browser is told the limit and why, instead of meeting "413 Content Too Large".
  process.env.VERCEL = '1';
  try {
    const vercel = (await status('owner')).body;
    assert.equal(vercel.formLimit, 4.5 * 1024 * 1024);
    assert.match(vercel.reason, /Blob storage is not connected to this deployment/);
  } finally { delete process.env.VERCEL; }
  const token = await identities.run(userHeaders('owner'), () => blobUploadRoute.POST(new Request('https://ad.test/api/admin/blob-upload', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ad.test' }, body: JSON.stringify({ type: 'blob.generate-client-token', payload: { pathname: `hero/${crypto.randomUUID()}.mp4`, clientPayload: 'hero', multipart: false } }) })));
  assert.equal(token.status, 503);
});

test('same-origin writes are recognised behind a proxy by the Host header, and other origins are still refused', async () => {
  const { sameOrigin } = await import('../app/lib/http.ts');
  const request = headers => new Request('http://localhost:3000/api/enquiries', { method: 'POST', headers });
  assert.doesNotThrow(() => sameOrigin(request({ origin: 'http://127.0.0.1:3000', host: '127.0.0.1:3000' })));
  assert.doesNotThrow(() => sameOrigin(request({ origin: 'https://admedia.example', 'x-forwarded-host': 'admedia.example' })));
  assert.throws(() => sameOrigin(request({ origin: 'https://attacker.invalid', host: '127.0.0.1:3000' })), /Cross-origin/);
  assert.throws(() => sameOrigin(request({ origin: 'null', host: '127.0.0.1:3000' })), /Cross-origin/);
});
