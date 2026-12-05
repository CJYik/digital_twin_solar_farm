import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createGateway } from '../gateway.mjs';

const dist = mkdtempSync(join(tmpdir(), 'vsf-static-'));
const source = 'const telemetry = "five-minute observations";\n'.repeat(1000);
let server, base;
before(async () => {
  writeFileSync(join(dist, 'app.js'), source);
  server = createGateway({ backend: 'http://127.0.0.1:1', agents: 'http://127.0.0.1:1', token: 'test', dist });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { await new Promise(resolve => server.close(resolve)); rmSync(dist, { recursive: true }); });
function read(headers = {}, method = 'GET') {
  return new Promise((resolve, reject) => {
    http.request(`${base}/app.js`, { headers, method }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    }).on('error', reject).end();
  });
}
test('static scripts transfer compressed and round-trip unchanged', async () => {
  const result = await read({ 'accept-encoding': 'gzip' });
  assert.equal(result.status, 200);
  assert.equal(result.headers['content-encoding'], 'gzip');
  assert.equal(result.headers.vary, 'Accept-Encoding');
  assert.equal(gunzipSync(result.body).toString(), source);
  assert.ok(result.body.length < Buffer.byteLength(source) / 4);
});
test('revalidation returns 304; gzip q=0 and HEAD are respected', async () => {
  const first = await read({ 'accept-encoding': 'gzip;q=0' });
  assert.equal(first.headers['content-encoding'], undefined);
  assert.equal(first.body.toString(), source);
  const cached = await read({ 'if-none-match': first.headers.etag });
  assert.equal(cached.status, 304);
  assert.equal(cached.body.length, 0);
  const head = await read({ 'accept-encoding': 'gzip' }, 'HEAD');
  assert.equal(head.status, 200);
  assert.equal(head.body.length, 0);
  writeFileSync(join(dist, 'app.js'), `${source}// changed`);
  const changed = await read({ 'if-none-match': first.headers.etag });
  assert.equal(changed.status, 200);
  assert.notEqual(changed.headers.etag, first.headers.etag);
});

test('leaving during a static file lookup keeps the gateway available', async () => {
  server.once('request', (_req, res) => res.destroy());
  await assert.rejects(read(), {code:'ECONNRESET'});
  assert.equal((await read()).status, 200);
});
