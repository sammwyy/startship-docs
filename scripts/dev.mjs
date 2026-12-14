import { watch } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, root } from './build.mjs';

const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.ico': 'image/vnd.microsoft.icon', '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
};

async function readPage(file) {
  try {
    let entry = await stat(file);
    if (entry.isDirectory()) {
      file = join(file, 'index.html');
      entry = await stat(file);
    }
    if (!entry.isFile()) return null;
    return { file, body: await readFile(file) };
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
    return null;
  }
}

export function createPreviewServer(output) {
  return createServer(async (request, response) => {
    let path;
    try {
      path = resolve(output, `.${decodeURIComponent(new URL(request.url, 'http://localhost').pathname)}`);
    } catch {
      response.writeHead(400).end();
      return;
    }
    if (path !== output && !path.startsWith(`${output}${sep}`)) {
      response.writeHead(404).end();
      return;
    }
    try {
      const found = await readPage(path);
      const page = found ?? await readPage(join(output, '404.html'));
      if (page) {
        response.writeHead(found ? 200 : 404, {
          'Content-Type': mime[extname(page.file)] ?? 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
        });
        response.end(request.method === 'HEAD' ? undefined : page.body);
      } else {
        response.writeHead(503, {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
          'Retry-After': '1',
        }).end('Docs preview is rebuilding. Try again shortly.');
      }
    } catch (error) {
      console.error(error.message);
      response.writeHead(500).end('Could not read the docs preview.');
    }
  });
}

async function startPreview() {
  const output = join(root, 'dist');
  const port = Number(process.env.PORT || 4173);
  await build();
  let pending;
  let rebuild = Promise.resolve();
  for (const directory of ['content', 'public']) {
    watch(join(root, directory), { recursive: true }, () => {
      clearTimeout(pending);
      pending = setTimeout(() => {
        rebuild = rebuild.then(() => build()).catch(error => console.error(error.message));
      }, 100);
    });
  }
  createPreviewServer(output).listen(port, '127.0.0.1', () => console.log(`Docs preview: http://127.0.0.1:${port}`));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await startPreview();
