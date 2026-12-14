import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createPreviewServer } from '../scripts/dev.mjs';

test('preview survives missing output during a rebuild and serves the regenerated files', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'startship-docs-preview-'));
  const output = join(directory, 'dist');
  const buildFixture = () => {
    mkdirSync(output);
    writeFileSync(join(output, '404.html'), '<h1>Not found</h1>');
    writeFileSync(join(output, 'index.html'), '<h1>Overview</h1>');
    writeFileSync(join(output, 'site.webmanifest'), '{}');
  };
  buildFixture();
  const server = createPreviewServer(output).listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    rmSync(directory, { recursive: true, force: true });
  });
  await once(server, 'listening');
  const get = path => fetch(`http://127.0.0.1:${server.address().port}${path}`);

  const missing = await get('/missing/');
  assert.equal(missing.status, 404);
  assert.equal(await missing.text(), '<h1>Not found</h1>');

  rmSync(output, { recursive: true });
  const rebuilding = await get('/missing/');
  assert.equal(rebuilding.status, 503);
  assert.equal(rebuilding.headers.get('retry-after'), '1');
  assert.match(await rebuilding.text(), /rebuilding/);

  buildFixture();
  const restored = await get('/');
  assert.equal(restored.status, 200);
  assert.equal(await restored.text(), '<h1>Overview</h1>');
  assert.equal((await get('/site.webmanifest')).headers.get('content-type'), 'application/manifest+json');
  assert.equal((await get('/missing/')).status, 404);
});
