import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { build, connectPages, parsePage, root } from '../scripts/build.mjs';

const page = (filename, body) => parsePage(`---\ntitle: Test page\ndescription: A test page\norder: 1\n---\n\n${body}`, filename);
const publicDir = join(root, 'public');

test('links target heading anchors, and backlinks exclude self and duplicate links', () => {
  const start = page('index.md', '[Guide](/guides/test#using-files) and [another link](/guides/test/)');
  const guide = page('guides/test.md', '## Using `files`\n\n[This heading](#using-files)\n\n## Using files');
  connectPages([start, guide], publicDir);
  assert.deepEqual(guide.headings.map(heading => heading.id), ['using-files', 'using-files-1']);
  assert.deepEqual(guide.backlinks, [start]);
  assert.deepEqual(start.backlinks, []);
  assert.equal(start.links[0].token.attrGet('href'), '/guides/test/#using-files');
});

test('reports a missing page, missing heading, and missing image together', () => {
  const start = page('index.md', '[Missing page](/guides/missing/) and [missing heading](#missing)\n\n![Missing image](/assets/missing.png)');
  assert.throws(() => connectPages([start], publicDir),
    /Broken internal links:\nindex\.md: \/guides\/missing\/\nindex\.md: #missing\nindex\.md: \/assets\/missing\.png/);
});

test('build publishes a linked, searchable static site and LLM files', t => {
  const output = mkdtempSync(join(tmpdir(), 'startship-docs-'));
  t.after(() => rmSync(output, { recursive: true, force: true }));
  const count = build({ output });
  const read = path => readFileSync(join(output, path), 'utf8');
  assert.match(read('index.html'), /<div class="eyebrow">SELF-HOSTED DEPLOYMENT<\/div>/);
  assert.match(read('assets/site.css'), /\.toc a \{ break-inside: avoid; \}/);
  const route = '/start/installation/';
  const html = read('start/installation/index.html');
  assert.match(html, /<link rel="canonical" href="https:\/\/docs\.startship\.sh\/start\/installation\/"/);
  assert.match(html, /"@type":"TechArticle".*"@type":"BreadcrumbList"/);
  assert.match(html, /<h2 id="docker-compose">/);
  assert.match(html, /<h2>Linked from<\/h2>\s*<ul>.*>Startship documentation<\/a>/);
  assert.match(html, /<span class="hljs-/);
  assert.match(read('start/installation/index.md'), /^# Install Startship\n/);
  assert.match(read('llms.txt'), /https:\/\/docs\.startship\.sh\/start\/installation\/index\.md/);
  assert.match(read('llms-full.txt'), /^# Startship documentation\n\nSource: https:\/\/docs\.startship\.sh\/\n/);
  assert.match(read('llms-full.txt'), /Source: https:\/\/docs\.startship\.sh\/start\/installation\//);
  assert.match(read('robots.txt'), /Sitemap: https:\/\/docs\.startship\.sh\/sitemap\.xml/);
  assert.match(read('sitemap.xml'), /<loc>https:\/\/docs\.startship\.sh\/start\/installation\/<\/loc>/);
  assert.equal(read('CNAME'), 'docs.startship.sh\n');
  assert.match(read('404.html'), /<meta name="robots" content="noindex">/);
  const search = JSON.parse(read('search.json'));
  assert.equal(search.length, count);
  assert.ok(search.find(page => page.route === route).headings.some(heading => heading.id === 'docker-compose'));
  const recoveryRoute = '/guides/recovery/';
  assert.match(read('guides/recovery/index.md'), /^# Operational recovery\n/);
  assert.match(read('llms.txt'), /https:\/\/docs\.startship\.sh\/guides\/recovery\/index\.md/);
  assert.ok(search.find(page => page.route === recoveryRoute).headings.some(heading => heading.id === 'daemon-crash-or-docker-outage'));
});
