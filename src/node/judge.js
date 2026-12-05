// Optional LLM judge: merges assumption keys that mean the same decision but share no words.
// Off by default. Sends only assumption keys and questions, never the PRD or the builds.
import { normKey } from '../normalize.js';
import { complete } from './providers.js';

/**
 * Collect one question per normalised key.
 * @param {{assumptions: import('../contract.js').Assumption[]}[]} builds
 */
export function judgeInput(builds) {
  /** @type {Map<string,string>} */ const m = new Map();
  for (const b of builds) for (const a of b.assumptions) if (!m.has(normKey(a.key))) m.set(normKey(a.key), a.question);
  return [...m.entries()].slice(0, 300).map(([key, question]) => ({ key, question }));
}

/**
 * The exact text sent to the judge.
 * @param {{key: string, question: string}[]} items
 */
export function judgePrompt(items) {
  return `These are decisions reported by different builds of the same product. Group the keys that refer to the SAME underlying decision (even if worded differently). Do not group decisions that are merely related. Reply with JSON only: {"groups": [["key1","key2"], ...]}. Omit keys that stand alone.\n\n${items.map((i) => `${i.key}: ${i.question}`).join('\n')}`;
}

/**
 * Parse the judge's reply into an alias map (normalised key -> group name). Unknown keys are ignored.
 * @param {string} text
 * @param {{key: string}[]} items
 * @returns {Record<string,string>}
 */
export function parseJudge(text, items) {
  const known = new Set(items.map((i) => i.key));
  const m = String(text).match(/\{[\s\S]*\}/);
  if (!m) return {};
  let data;
  try {
    data = JSON.parse(m[0]);
  } catch {
    return {};
  }
  /** @type {Record<string,string>} */ const out = {};
  for (const g of Array.isArray(data?.groups) ? data.groups : []) {
    if (!Array.isArray(g)) continue;
    const keys = g.map(String).filter((k) => known.has(k)).sort();
    if (keys.length < 2) continue;
    for (const k of keys) out[k] = keys[0];
  }
  return out;
}

/**
 * @param {import('./providers.js').Agent} agent
 * @param {{assumptions: import('../contract.js').Assumption[]}[]} builds
 * @param {{env: Record<string,string|undefined>, transport?: import('./providers.js').Transport}} o
 */
export async function runJudge(agent, builds, o) {
  const items = judgeInput(builds);
  const res = await complete(agent, judgePrompt(items), { maxTokens: 4000, env: o.env, transport: o.transport });
  return parseJudge(res.text, items);
}
