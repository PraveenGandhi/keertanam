import path from 'node:path';

export const ROOT = process.cwd();
export const BASE_PATH = (process.env.BASE_PATH ?? '').replace(/\/+$/, '');
export const PUBLIC_DIR = path.join(ROOT, 'public');
export const DIST_DIR = path.join(ROOT, 'dist');

export function url(pathname: string): string {
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${BASE_PATH}${clean}`;
}
