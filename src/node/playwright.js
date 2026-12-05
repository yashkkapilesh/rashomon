// Find Playwright without making it a dependency: it is an optional peer. Looks in the working
// directory, then next to rashomon, then on NODE_PATH. Node-only.
import { createRequire } from 'node:module';
import { join } from 'node:path';

/** Message shown when Playwright is not installed. */
export const INSTALL_HINT = [
  'Playwright is not installed, so builds were compared on their assumptions only (no screenshots or probes).',
  'To add screenshots and empty/error/invalid probes, install it next to your project:',
  '  npm install --save-dev playwright && npx playwright install chromium',
].join('\n');

/**
 * @param {{cwd?: string, names?: string[]}} [o]
 * @returns {{chromium: any, firefox?: any, webkit?: any, version?: string}|null}
 */
export function loadPlaywright(o = {}) {
  const cwd = o.cwd ?? process.cwd();
  const names = o.names ?? ['playwright', 'playwright-core'];
  const requirers = [createRequire(join(cwd, 'noop.js')), createRequire(import.meta.url)];
  for (const req of requirers) {
    for (const name of names) {
      try {
        const pw = req(name);
        if (pw && pw.chromium) {
          let version;
          try {
            version = req(`${name}/package.json`).version;
          } catch {
            version = undefined;
          }
          return { ...pw, chromium: pw.chromium, firefox: pw.firefox, webkit: pw.webkit, version };
        }
      } catch {
        // try the next location
      }
    }
  }
  return null;
}
