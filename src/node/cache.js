// Content-addressed cache of build replies, keyed by spec hash + agent + slot.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256 } from './files.js';

export const CACHE_VERSION = 1;

/**
 * @param {{specHash: string, provider: string, model: string, slot: number, maxTokens: number}} k
 */
export function cacheKey(k) {
  return sha256(JSON.stringify([CACHE_VERSION, k.specHash, k.provider, k.model, k.slot, k.maxTokens])).slice(0, 32);
}

export class Cache {
  /** @param {string} dir */
  constructor(dir) {
    this.dir = dir;
  }

  /** @param {string} key */
  file(key) {
    if (!/^[a-f0-9]{16,64}$/.test(key)) throw new Error('bad cache key');
    return join(this.dir, `${key}.json`);
  }

  /** @param {string} key @returns {{html: string, json: string, agent: string}|null} */
  get(key) {
    const f = this.file(key);
    if (!existsSync(f)) return null;
    try {
      const v = JSON.parse(readFileSync(f, 'utf8'));
      return typeof v.html === 'string' && typeof v.json === 'string' ? v : null;
    } catch {
      return null;
    }
  }

  /** @param {string} key @param {{html: string, json: string, agent: string}} v */
  set(key, v) {
    mkdirSync(this.dir, { recursive: true });
    writeFileSync(this.file(key), JSON.stringify({ html: v.html, json: v.json, agent: v.agent }));
  }
}
