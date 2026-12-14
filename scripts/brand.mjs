import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { gunzipSync } from 'node:zlib';

const main = 'https://codeload.github.com/sammwyy/startship-branding/tar.gz/refs/heads/main';
const fallback = new URL('../brand/', import.meta.url);
const assets = {
  ...Object.fromEntries([
    'favicon.svg', 'favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'favicon-48x48.png',
    'apple-touch-icon.png', 'android-chrome-192x192.png', 'android-chrome-512x512.png',
    'maskable-512x512.png', 'site.webmanifest',
  ].map(file => [file, `assets/favicon/${file}`])),
  'logo-currentcolor.svg': 'assets/svg/logo-currentcolor.svg',
  'mark-brand.svg': 'assets/svg/mark-brand.svg',
  'og-image.png': 'assets/social/og-image.png',
  'tokens.css': 'assets/tokens.css',
};

function collect(read, manifest = {}) {
  const entries = manifest.assets ?? [];
  const tokens = typeof manifest.tokens === 'string' ? manifest.tokens : manifest.tokens?.path;
  const paths = Object.fromEntries(Object.entries(assets).map(([file, path]) => {
    const id = posix.parse(file).name;
    const entry = entries.find(asset => asset.path === path || posix.basename(asset.path ?? '') === file)
      ?? entries.find(asset => asset.id === file.replace('.', '-') || (asset.id === id && asset.format === posix.extname(file).slice(1)));
    return [file, (file === 'tokens.css' && tokens) || entry?.path || path];
  }));
  const files = Object.fromEntries(Object.entries(paths).map(([file, path]) => {
    if (!/^[\w.-]+(?:\/[\w.-]+)*$/.test(path) || path.split('/').some(part => part === '.' || part === '..')) {
      throw new Error(`Invalid branding asset path: ${path}`);
    }
    const body = read(path);
    if (!body.length) throw new Error(`Empty branding asset: ${path}`);
    return [file, body];
  }));
  const webmanifest = JSON.parse(files['site.webmanifest']);
  for (const icon of webmanifest.icons) {
    const file = Object.keys(paths).find(file => file.endsWith('.png')
      && (file === posix.basename(icon.src) || posix.basename(paths[file]) === posix.basename(icon.src)));
    if (!file) throw new Error(`Unpackaged branding manifest icon: ${icon.src}`);
    icon.src = `/brand/${file}`;
  }
  files['site.webmanifest'] = JSON.stringify(webmanifest, null, 2) + '\n';
  return files;
}

export async function loadBrand(url = process.env.STARTSHIP_BRANDING_URL || main) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const maxBuffer = 24 * 1024 * 1024;
    const archive = gunzipSync(Buffer.from(await response.arrayBuffer()), { maxOutputLength: maxBuffer });
    const tar = args => execFileSync('tar', [...args], { input: archive, maxBuffer, stdio: ['pipe', 'pipe', 'pipe'] });
    const names = new Set(tar(['-tf', '-']).toString().trim().split('\n'));
    const prefix = names.values().next().value;
    if (!/^[\w.-]+\/$/.test(prefix) || prefix === './' || prefix === '../') throw new Error('Missing archive root');
    const read = path => {
      if (!names.has(prefix + path)) throw new Error(`Missing branding asset: ${path}`);
      return tar(['-xOf', '-', '--', prefix + path]);
    };
    const manifest = names.has(prefix + 'manifest.json') ? JSON.parse(read('manifest.json')) : undefined;
    const files = collect(read, manifest);
    const revision = archive[156] === 103 && archive.toString('ascii', 512, 1024).match(/\bcomment=([a-f0-9]{40})\n/)?.[1];
    console.log(`Using shared Startship branding${revision ? ` at ${revision}` : ''}.`);
    return files;
  } catch (error) {
    console.warn(`Using bundled Startship branding (${error.message}).`);
    return collect(path => readFileSync(new URL(path, fallback)));
  }
}
