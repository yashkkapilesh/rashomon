// Fan one PRD out to N agents. Each build lands in its own isolated folder.
import { join } from 'node:path';
import { mkdtempSync, rmSync, renameSync, existsSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extractBuild, parseAssumptions, validateHtml } from '../contract.js';
import { buildPrompt, specHash, write } from './files.js';
import { assignSlots, complete } from './providers.js';
import { Cache, cacheKey } from './cache.js';

/**
 * @param {{spec: string, runDir: string, n: number, agents: import('./providers.js').Agent[], env: Record<string,string|undefined>, maxTokens: number, cacheDir: string, noCache?: boolean, transport?: import('./providers.js').Transport, log?: (s: string) => void, concurrency?: number}} o
 */
export async function runBuilds(o) {
  const slots = assignSlots(o.agents, o.n);
  const prompt = buildPrompt(o.spec);
  const hash = specHash(o.spec);
  const cache = new Cache(o.cacheDir);
  const log = o.log ?? (() => {});
  /** @type {{id: string, agent: string, cached: boolean, ok: boolean, error?: string, tokens: number}[]} */
  const results = [];
  let next = 0;
  const worker = async () => {
    while (next < slots.length) {
      const i = next++;
      const s = slots[i];
      const id = `build-${i + 1}`;
      const label = `${s.provider}:${s.model}`;
      const key = cacheKey({ specHash: hash, provider: s.provider, model: s.model, slot: s.slot, maxTokens: o.maxTokens });
      // Isolated temp dir per build; moved into the run folder only once complete.
      const tmp = mkdtempSync(join(tmpdir(), 'rashomon-build-'));
      try {
        let hit = o.noCache ? null : cache.get(key);
        let tokens = 0;
        if (!hit) {
          log(`${id}  asking ${label}`);
          const res = await complete(s, prompt, { maxTokens: o.maxTokens, env: o.env, transport: o.transport });
          tokens = res.tokens;
          const b = extractBuild(res.text);
          if (!b) throw new Error('reply did not contain an ```html block and a ```json block');
          hit = { html: b.html, json: b.json, agent: label };
          cache.set(key, hit);
        } else log(`${id}  cached ${label}`);
        const h = validateHtml(hit.html);
        const a = parseAssumptions(hit.json);
        write(join(tmp, 'index.html'), hit.html);
        write(join(tmp, 'assumptions.json'), hit.json);
        write(join(tmp, 'meta.json'), `${JSON.stringify({ agent: label, provider: s.provider, model: s.model, family: s.family, cached: tokens === 0, outputTokens: tokens, maxTokens: o.maxTokens }, null, 2)}\n`);
        const dest = join(o.runDir, id);
        if (existsSync(dest)) rmSync(dest, { recursive: true, force: true });
        try {
          renameSync(tmp, dest);
        } catch {
          cpSync(tmp, dest, { recursive: true });
          rmSync(tmp, { recursive: true, force: true });
        }
        results.push({ id, agent: label, cached: tokens === 0, ok: h.ok && a.ok, tokens, ...(h.ok && a.ok ? {} : { error: [...h.errors, ...a.errors][0] }) });
      } catch (e) {
        rmSync(tmp, { recursive: true, force: true });
        results.push({ id, agent: label, cached: false, ok: false, tokens: 0, error: /** @type {Error} */ (e).message });
        log(`${id}  failed: ${/** @type {Error} */ (e).message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(o.concurrency ?? 3, slots.length) }, worker));
  return results.sort((a, b) => Number(a.id.slice(6)) - Number(b.id.slice(6)));
}
