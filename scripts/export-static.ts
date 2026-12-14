import fs from 'node:fs';
import path from 'node:path';
import { DIST_DIR, PUBLIC_DIR } from '../server/config';
import { listRoutes, renderRoute } from '../server/view';

fs.rmSync(DIST_DIR, { recursive: true, force: true });
fs.mkdirSync(DIST_DIR, { recursive: true });
fs.cpSync(PUBLIC_DIR, DIST_DIR, { recursive: true });

const vendorDir = path.join(DIST_DIR, 'vendor');
fs.mkdirSync(vendorDir, { recursive: true });
fs.copyFileSync(
  path.join(process.cwd(), 'node_modules', 'unpoly', 'unpoly.min.js'),
  path.join(vendorDir, 'unpoly.js'),
);

const routes = listRoutes();

for (const route of routes) {
  const rendered = renderRoute(route.renderPath, route.lang, new URLSearchParams());
  const directory = path.join(DIST_DIR, route.path.replace(/^\//, ''));
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'index.html'), rendered.html);
}

const notFound = renderRoute('/__not_found__', 'en', new URLSearchParams());
fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFound.html);

console.log(`Exported ${routes.length} pages to ${path.relative(process.cwd(), DIST_DIR)}/`);
