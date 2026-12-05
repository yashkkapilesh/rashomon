// Reading and writing run folders. Every input is untrusted: size-capped, path-confined.
import { readFileSync, existsSync, statSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve, relative, isAbsolute, sep } from 'node:path';
import { MAX_INPUT_BYTES, MAX_BUILD_BYTES } from '../util.js';
import { parseAssumptions, validateHtml, CONTRACT_TEXT } from '../contract.js';

/** @param {string} s */
export const sha256 = (s) => createHash('sha256').update(s).digest('hex');

/**
 * Read a text file with a size cap.
 * @param {string} file
 * @param {number} [max]
 */
export function readText(file, max = MAX_INPUT_BYTES) {
  const st = statSync(file);
  if (!st.isFile()) throw new Error(`${file} is not a file`);
  if (st.size > max) throw new Error(`${file} is larger than ${max} bytes`);
  return readFileSync(file, 'utf8');
}

/**
 * Resolve `p` under `root` and refuse anything that escapes it.
 * @param {string} root
 * @param {string} p
 */
export function confined(root, p) {
  const base = resolve(root);
  const full = resolve(base, p);
  const rel = relative(base, full);
  if (rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))) return full;
  throw new Error(`path escapes ${base}: ${p}`);
}

/**
 * Normalise spec text so cosmetic whitespace edits do not bust the cache.
 * @param {string} text
 */
export function specHash(text) {
  return sha256(String(text).replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trim());
}

/**
 * PRD with line numbers, so agents can cite lines.
 * @param {string} text
 */
export function numbered(text) {
  const lines = String(text).replace(/\r\n/g, '\n').split('\n');
  const w = String(lines.length).length;
  return lines.map((l, i) => `${String(i + 1).padStart(w)} | ${l}`).join('\n');
}

/**
 * The full prompt each build agent receives.
 * @param {string} spec
 */
export function buildPrompt(spec) {
  return `${CONTRACT_TEXT}\n\nReply with exactly two fenced blocks: first \`\`\`html (the whole index.html), then \`\`\`json (the whole assumptions.json).\n\nPRD (line numbers added for prd_line):\n\n${numbered(spec)}\n`;
}

/** @param {string} dir */
export const buildDirs = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter((d) => d.isDirectory() && /^build-\d+$/.test(d.name))
        .map((d) => d.name)
        .sort((a, b) => Number(a.slice(6)) - Number(b.slice(6)))
    : [];

/** @param {string} file */
function readJson(file) {
  try {
    return JSON.parse(readText(file));
  } catch {
    return null;
  }
}

/**
 * Load every build-k folder in a run directory and validate it against the contract.
 * @param {string} runDir
 * @param {{prdLines?: number}} [o]
 */
export function loadBuilds(runDir, o = {}) {
  return buildDirs(runDir).map((id) => {
    const dir = join(runDir, id);
    /** @type {string[]} */ const errors = [];
    /** @type {string[]} */ const warnings = [];
    const htmlFile = join(dir, 'index.html');
    let html = '';
    if (!existsSync(htmlFile)) errors.push('index.html is missing');
    else {
      try {
        html = readText(htmlFile, MAX_BUILD_BYTES);
        const h = validateHtml(html);
        errors.push(...h.errors);
        warnings.push(...h.warnings);
      } catch (e) {
        errors.push(/** @type {Error} */ (e).message);
      }
    }
    const aFile = join(dir, 'assumptions.json');
    let assumptions = /** @type {import('../contract.js').Assumption[]} */ ([]);
    let agent = '';
    if (!existsSync(aFile)) errors.push('assumptions.json is missing');
    else {
      try {
        const res = parseAssumptions(readText(aFile), { prdLines: o.prdLines });
        errors.push(...res.errors);
        warnings.push(...res.warnings);
        assumptions = res.assumptions;
        agent = res.agent;
      } catch (e) {
        errors.push(/** @type {Error} */ (e).message);
      }
    }
    const meta = readJson(join(dir, 'meta.json')) || {};
    const probes = readJson(join(dir, 'probes.json'));
    let shot = '';
    for (const [f, mime] of [['shot.jpg', 'image/jpeg'], ['shot.png', 'image/png']]) {
      const p = join(dir, f);
      if (!shot && existsSync(p) && statSync(p).size < 4 * 1024 * 1024) shot = `data:${mime};base64,${readFileSync(p).toString('base64')}`;
    }
    return {
      id,
      dir,
      agent: String(meta.agent || agent || '').slice(0, 80),
      assumptions,
      probes: probes && typeof probes === 'object' && probes.outcomes && typeof probes.outcomes === 'object' ? probes.outcomes : {},
      ok: errors.length === 0,
      errors,
      warnings,
      shot,
      hasHtml: !!html,
    };
  });
}

/**
 * Write a file, creating parent folders.
 * @param {string} file
 * @param {string|Buffer} data
 */
export function write(file, data) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, data);
}
