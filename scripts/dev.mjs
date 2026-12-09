import { createReadStream, existsSync, statSync, watch } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { build, root } from './build.mjs';

const output = join(root, 'dist');
const port = Number(process.env.PORT || 4173);
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
};

build();
let pending;
for (const directory of ['content', 'public']) {
  watch(join(root, directory), { recursive: true }, () => {
    clearTimeout(pending);
    pending = setTimeout(() => {
      try { build(); } catch (error) { console.error(error.message); }
    }, 100);
  });
}

createServer((request, response) => {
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
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
  const found = existsSync(path) && statSync(path).isFile();
  const file = found ? path : join(output, '404.html');
  response.writeHead(found ? 200 : 404, {
    'Content-Type': mime[extname(file)] ?? 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  if (request.method === 'HEAD') response.end();
  else createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`Docs preview: http://127.0.0.1:${port}`));
