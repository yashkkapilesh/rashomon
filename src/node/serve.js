// Local static viewer for a run folder: the report plus each build, live.
// Binds to 127.0.0.1 only. Builds are served with a sandboxing CSP and no network.
import { createServer } from 'node:http';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { resolve, relative, isAbsolute, sep, extname } from 'node:path';

const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json; charset=utf-8', '.md': 'text/markdown; charset=utf-8' };

/**
 * Map a request path to a file inside root, or null if it escapes or is not allowed.
 * Decodes first, so "..%2f" and "%2e%2e/" are caught after decoding.
 * @param {string} root
 * @param {string} urlPath
 */
export function safePath(root, urlPath) {
  let p;
  try {
    p = decodeURIComponent(String(urlPath).split('?')[0].split('#')[0]);
  } catch {
    return null;
  }
  if (p.includes('\0') || p.includes('\\')) return null;
  if (p.endsWith('/')) p += 'index.html';
  if (p === '/index.html') p = '/report.html';
  const base = resolve(root);
  const full = resolve(base, `.${p.startsWith('/') ? p : `/${p}`}`);
  const rel = relative(base, full);
  if (rel.startsWith('..') || isAbsolute(rel) || rel.split(sep).some((s) => s === '..' || s.startsWith('.'))) return null;
  if (!(extname(full) in TYPES)) return null;
  return full;
}

/**
 * @param {string} root
 * @param {{port?: number, host?: string}} [o]
 * @returns {Promise<{url: string, close: () => Promise<void>}>}
 */
export function serve(root, o = {}) {
  const base = resolve(root);
  const server = createServer((req, res) => {
    const full = safePath(base, req.url || '/');
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405).end();
      return;
    }
    if (!full || !existsSync(full) || !statSync(full).isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found');
      return;
    }
    const isBuild = /(^|[\\/])build-\d+[\\/]index\.html$/.test(relative(base, full));
    /** @type {Record<string,string>} */ const types = TYPES;
    res.writeHead(200, {
      'content-type': types[extname(full)],
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'content-security-policy': isBuild
        ? "sandbox allow-scripts allow-forms allow-modals; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'"
        : "default-src 'none'; style-src 'unsafe-inline'; img-src data: 'self'; font-src data:",
    });
    res.end(req.method === 'HEAD' ? undefined : readFileSync(full));
  });
  return new Promise((ok) => {
    server.listen(o.port ?? 0, o.host ?? '127.0.0.1', () => {
      const a = /** @type {import('node:net').AddressInfo} */ (server.address());
      ok({ url: `http://${o.host ?? '127.0.0.1'}:${a.port}/`, close: () => new Promise((r) => server.close(() => r(undefined))) });
    });
  });
}

