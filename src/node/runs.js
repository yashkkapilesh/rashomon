// Creating run folders: .rashomon/runs/<id>/ with spec.md, run.json, PROMPT.md and build-k/.
import { mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { buildPrompt, specHash, write, readText } from './files.js';

/**
 * Run id: UTC timestamp plus the first 8 hex of the spec hash.
 * @param {string} hash
 * @param {Date} [now]
 */
export function runId(hash, now = new Date()) {
  const t = now.toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');
  return `${t}-${hash.slice(0, 8)}`;
}

/**
 * @param {{prd: string, n: number, root?: string, provenance: string, agents?: string[], now?: Date, id?: string}} o
 */
export function createRun(o) {
  const spec = readText(o.prd);
  const hash = specHash(spec);
  const id = o.id || runId(hash, o.now);
  if (!/^[A-Za-z0-9._-]{1,80}$/.test(id) || id.startsWith('.')) throw new Error(`bad run id ${id}`);
  const dir = resolve(o.root || '.rashomon/runs', id);
  mkdirSync(dir, { recursive: true });
  copyFileSync(o.prd, join(dir, 'spec.md'));
  write(join(dir, 'PROMPT.md'), buildPrompt(spec));
  for (let k = 1; k <= o.n; k++) mkdirSync(join(dir, `build-${k}`), { recursive: true });
  const meta = { id, specHash: hash, specName: basename(o.prd), n: o.n, provenance: o.provenance, agents: o.agents || [], createdAt: (o.now || new Date()).toISOString() };
  write(join(dir, 'run.json'), `${JSON.stringify(meta, null, 2)}\n`);
  return { dir, id, hash, spec, existed: existsSync(join(dir, 'build-1', 'index.html')) };
}
