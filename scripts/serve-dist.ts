import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { BASE_PATH, DIST_DIR } from '../server/config';

const PORT = Number(process.env.PORT ?? 4173);

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

async function waitForBuild(): Promise<void> {
  for (let attempt = 0; attempt < 300; attempt += 1) {
    if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  console.error('dist/index.html was not produced; run npm run build first.');
  process.exit(1);
}

await waitForBuild();

const server = http.createServer((request, response) => {
  const requestUrl = new URL(request.url ?? '/', 'http://localhost');
  let pathname = decodeURIComponent(requestUrl.pathname);
  if (BASE_PATH && (pathname === BASE_PATH || pathname.startsWith(`${BASE_PATH}/`))) {
    pathname = pathname.slice(BASE_PATH.length) || '/';
  } else if (BASE_PATH && pathname === '/') {
    response.writeHead(302, { Location: `${BASE_PATH}/` });
    response.end();
    return;
  }

  let file = path.join(DIST_DIR, pathname);
  if (pathname.endsWith('/')) file = path.join(file, 'index.html');
  else if (!path.extname(file) && fs.existsSync(path.join(file, 'index.html'))) {
    file = path.join(file, 'index.html');
  }

  if (!file.startsWith(DIST_DIR)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  fs.readFile(file, (error, body) => {
    if (error) {
      fs.readFile(path.join(DIST_DIR, '404.html'), (notFoundError, notFoundBody) => {
        response.writeHead(404, { 'Content-Type': MIME['.html'] });
        response.end(notFoundError ? 'Not found' : notFoundBody);
      });
      return;
    }
    response.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream' });
    response.end(body);
  });
});

server.listen(PORT, () => {
  console.log(`Preview: http://localhost:${PORT}${BASE_PATH || ''}/`);
});
