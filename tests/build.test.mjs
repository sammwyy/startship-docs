import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { build, connectPages, parsePage, root } from '../scripts/build.mjs';

const page = (filename, body) => parsePage(`---\ntitle: Test page\ndescription: A test page\norder: 1\n---\n\n${body}`, filename);
const publicDir = join(root, 'public');
const bundled = join(root, 'brand');

async function serveBrand(t, respond) {
  const server = createServer(respond).listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  return `http://127.0.0.1:${server.address().port}`;
}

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

test('build publishes a linked, searchable static site and LLM files', async t => {
  const output = mkdtempSync(join(tmpdir(), 'startship-docs-'));
  t.after(() => rmSync(output, { recursive: true, force: true }));
  const brandingUrl = await serveBrand(t, (_request, response) => response.writeHead(503).end());
  const count = await build({ output, brandingUrl });
  const read = path => readFileSync(join(output, path), 'utf8');
  for (const [file, source] of [
    ['favicon.svg', 'favicon'], ['favicon.ico', 'favicon'], ['favicon-16x16.png', 'favicon'],
    ['favicon-32x32.png', 'favicon'], ['favicon-48x48.png', 'favicon'], ['apple-touch-icon.png', 'favicon'],
    ['android-chrome-192x192.png', 'favicon'], ['android-chrome-512x512.png', 'favicon'], ['maskable-512x512.png', 'favicon'],
    ['logo-currentcolor.svg', 'svg'], ['mark-brand.svg', 'svg'], ['og-image.png', 'social'],
  ]) {
    assert.deepEqual(readFileSync(join(output, 'brand', file)), readFileSync(join(bundled, 'assets', source, file)), file);
  }
  assert.match(read('brand/tokens.css'), /--startship-lime:/);
  assert.deepEqual(JSON.parse(read('brand/site.webmanifest')).icons.map(icon => icon.src),
    ['/brand/android-chrome-192x192.png', '/brand/android-chrome-512x512.png', '/brand/maskable-512x512.png']);
  assert.match(read('assets/site.css'), /mask: url\('\/brand\/logo-currentcolor\.svg'\)/);
  assert.match(read('index.html'), /<div class="eyebrow">SELF-HOSTED DEPLOYMENT<\/div>/);
  assert.match(read('assets/site.css'), /\.toc a \{ break-inside: avoid; \}/);
  const route = '/start/installation/';
  const html = read('start/installation/index.html');
  for (const file of ['favicon.svg', 'favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'favicon-48x48.png',
    'apple-touch-icon.png', 'site.webmanifest', 'tokens.css']) {
    assert.ok(html.includes(`href="/brand/${file}"`), file);
  }
  assert.ok(html.includes('src="/brand/mark-brand.svg"'));
  for (const name of ['property="og:image"', 'name="twitter:image"']) {
    assert.ok(html.includes(`${name} content="https://docs.startship.sh/brand/og-image.png"`), name);
  }
  assert.match(html, /<link rel="canonical" href="https:\/\/docs\.startship\.sh\/start\/installation\/"/);
  assert.match(html, /"@type":"TechArticle".*"@type":"BreadcrumbList"/);
  assert.match(html, /<meta name="description" content="[^"]+">/);
  assert.match(html, /<meta property="og:title" content="Install Startship[^"]*">/);
  assert.match(html, /<meta property="og:url" content="https:\/\/docs\.startship\.sh\/start\/installation\/">/);
  assert.match(html, /<h2 id="docker-compose">/);
  assert.match(html, /<h2>Linked from<\/h2>\s*<ul>.*>Startship documentation<\/a>/);
  assert.match(html, /<span class="hljs-/);
  const firstDeployment = read('start/first-deployment/index.html');
  for (const base of [
    'https://hooks.example.com/_public/webhooks/github',
    'https://dashboard.example.com/api/webhooks/github',
  ]) {
    for (const target of ['app', '&lt;project-id&gt;']) {
      assert.ok(firstDeployment.includes(`<code>${base}/${target}</code>`));
    }
  }
  assert.ok(firstDeployment.includes('<h2 id="add-a-repository-webhook-manually">'));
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

  const origin = 'https://docs.startship.sh';
  const homepage = read('index.html');
  for (const part of [/<header class="top">([\s\S]*?)<\/header>/, /<footer class="footer">([\s\S]*?)<\/footer>/, /<div class="prose">([\s\S]*?)<\/div>/]) {
    assert.match(homepage.match(part)[1], /<a [^>]*href="https:\/\/startship\.sh">/);
  }
  assert.equal(read('robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
  assert.deepEqual([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]),
    search.map(page => origin + page.route));

  const llms = read('llms.txt');
  assert.match(llms, /^# Startship\n\n> [^\n]+\n\n## Overview\n\n/);
  assert.match(llms, /- \[Complete documentation\]\(https:\/\/docs\.startship\.sh\/llms-full\.txt\): [^\n]+/);
  assert.match(llms, /- \[Startship website\]\(https:\/\/startship\.sh\): [^\n]+/);
  const full = read('llms-full.txt');
  for (const { route, title, description } of search) {
    assert.ok(llms.includes(`- [${title}](${origin}${route}index.md): ${description}\n`), route);
    const raw = read(`.${route}index.md`);
    assert.ok(full.includes(raw.replace('\n\n', `\n\nSource: ${origin}${route}\n\n`)), route);
  }
});

test('build uses one shared branding snapshot or falls back as a unit', async t => {
  const workspace = mkdtempSync(join(tmpdir(), 'startship-branding-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  const fixture = join(workspace, 'startship-branding-main');
  cpSync(bundled, fixture, { recursive: true });
  const logo = '<svg xmlns="http://www.w3.org/2000/svg"><title>Shared logo</title></svg>';
  rmSync(join(fixture, 'assets/svg/logo-currentcolor.svg'));
  writeFileSync(join(fixture, 'assets/svg/shared-logo.svg'), logo);
  renameSync(join(fixture, 'assets/tokens.css'), join(fixture, 'assets/shared.css'));
  writeFileSync(join(fixture, 'manifest.json'), JSON.stringify({
    version: 1,
    tokens: 'assets/shared.css',
    assets: [{ id: 'logo-currentcolor', path: 'assets/svg/shared-logo.svg', format: 'svg' }],
  }));
  const archive = () => execFileSync('tar', ['-czf', '-', '-C', workspace, 'startship-branding-main']);
  const complete = archive();
  rmSync(join(fixture, 'assets/social/og-image.png'));
  const incomplete = archive();
  const requests = [];
  const url = await serveBrand(t, (request, response) => {
    requests.push(request.url);
    response.end(request.url === '/complete' ? complete : incomplete);
  });
  const output = join(workspace, 'dist');
  const outputLogo = () => readFileSync(join(output, 'brand/logo-currentcolor.svg'), 'utf8');
  await build({ output, brandingUrl: url + '/complete' });
  assert.equal(outputLogo(), logo);
  await build({ output, brandingUrl: url + '/incomplete' });
  assert.equal(outputLogo(), readFileSync(join(bundled, 'assets/svg/logo-currentcolor.svg'), 'utf8'));
  assert.deepEqual(requests, ['/complete', '/incomplete']);
});
