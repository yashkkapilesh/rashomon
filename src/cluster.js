// Group assumptions and probe outcomes from N builds into decision forks.
// Deterministic: same builds in, same forks out.
import { keyTokens, normKey, normValue, jaccard, isCosmetic } from './normalize.js';
import { SEVERITY_WEIGHT } from './contract.js';
import { PROBES, OUTCOME_LABELS } from './probes.js';
import { witness } from './util.js';

/**
 * @typedef {import('./contract.js').Assumption} Assumption
 * @typedef {object} Build
 * @property {string} id            folder name, e.g. build-1
 * @property {string} [label]       witness letter
 * @property {string} [agent]       free-text provenance, e.g. "anthropic" or "claude-code subagent"
 * @property {Assumption[]} assumptions
 * @property {Record<string,string>} [probes]  probe name -> outcome
 * @property {boolean} [ok]         met the output contract
 * @property {string} [shot]        screenshot path relative to the run dir
 */

/**
 * @typedef {object} Variant
 * @property {string} value     canonical value
 * @property {string} label     readable choice
 * @property {string[]} builds  witness letters
 */

/**
 * @typedef {object} Fork
 * @property {string} id
 * @property {string} key
 * @property {string} question
 * @property {string} category
 * @property {'high'|'medium'|'low'} severity
 * @property {number} weight
 * @property {boolean} cosmetic
 * @property {'assumption'|'probe'} source
 * @property {Variant[]} variants
 * @property {string[]} silent      builds that never addressed it
 * @property {number} addressed
 * @property {boolean} diverged
 * @property {number} split         0..1 normalised Shannon entropy of the variants
 * @property {{line: number, count: number}[]} prdLines
 * @property {string} prdQuote
 */

const SEV_ORDER = { high: 3, medium: 2, low: 1 };

/**
 * @param {string[]} xs
 * @returns {string}
 */
function mode(xs) {
  /** @type {Map<string, number>} */ const m = new Map();
  for (const x of xs) if (x) m.set(x, (m.get(x) ?? 0) + 1);
  let best = '';
  let n = 0;
  for (const [k, c] of m) if (c > n) [best, n] = [k, c];
  return best;
}

/**
 * Normalised Shannon entropy of group sizes.
 * @param {number[]} sizes
 */
export function splitEntropy(sizes) {
  const total = sizes.reduce((a, b) => a + b, 0);
  if (total < 2 || sizes.length < 2) return 0;
  let h = 0;
  for (const s of sizes) if (s > 0) h -= (s / total) * Math.log2(s / total);
  return Math.round((h / Math.log2(total)) * 1000) / 1000;
}

/**
 * Cluster builds into forks.
 * @param {Build[]} builds
 * @param {{threshold?: number, aliases?: Record<string,string>}} [o]
 *   threshold: Jaccard similarity needed to merge differently worded keys (default 0.6).
 *   aliases: optional normalised-key -> group-name map (from the LLM judge) applied first.
 * @returns {Fork[]}
 */
export function clusterForks(builds, o = {}) {
  const threshold = o.threshold ?? 0.6;
  const aliases = o.aliases ?? {};
  const letters = builds.map((b, i) => b.label || witness(i));
  /** @type {{key: string, toks: string[], entries: {b: number, a: Assumption}[]}[]} */
  const clusters = [];
  /** @type {Map<string, number>} */ const byKey = new Map();

  builds.forEach((b, bi) => {
    for (const a of b.assumptions || []) {
      const nk = normKey(a.key);
      const group = aliases[nk] ? `alias:${aliases[nk]}` : nk;
      const toks = keyTokens(a.key);
      let ci = byKey.get(group);
      if (ci !== undefined && clusters[ci].entries.some((e) => e.b === bi)) ci = undefined;
      if (ci === undefined && !aliases[nk]) {
        let best = -1;
        let bestSim = threshold;
        clusters.forEach((c, i) => {
          if (c.entries.some((e) => e.b === bi)) return;
          let sim = jaccard(toks, c.toks);
          // Same PRD line and a similar question: the same decision under a different key.
          if (sim < bestSim && a.prdLine && c.entries.some((e) => e.a.prdLine === a.prdLine)) {
            const q = keyTokens(a.question);
            const qs = Math.max(...c.entries.filter((e) => e.a.prdLine === a.prdLine).map((e) => jaccard(q, keyTokens(e.a.question))));
            if (qs >= 0.5) sim = Math.max(sim, qs);
          }
          if (sim >= bestSim && (sim > bestSim || best < 0)) [best, bestSim] = [i, sim];
        });
        if (best >= 0) ci = best;
      }
      if (ci === undefined) {
        ci = clusters.length;
        clusters.push({ key: group.startsWith('alias:') ? group.slice(6) : nk, toks, entries: [] });
        byKey.set(group, ci);
      }
      clusters[ci].entries.push({ b: bi, a });
    }
  });

  /** @type {Fork[]} */
  const forks = clusters.map((c) => {
    /** @type {Map<string, {labels: string[], builds: number[]}>} */ const vs = new Map();
    for (const e of c.entries) {
      const v = normValue(e.a.value || e.a.choice);
      if (!vs.has(v)) vs.set(v, { labels: [], builds: [] });
      const g = /** @type {{labels: string[], builds: number[]}} */ (vs.get(v));
      g.labels.push(e.a.choice || e.a.value);
      g.builds.push(e.b);
    }
    const variants = [...vs.entries()]
      .map(([value, g]) => ({ value, label: mode(g.labels) || value, builds: g.builds.sort((x, y) => x - y).map((i) => letters[i]) }))
      .sort((x, y) => y.builds.length - x.builds.length || x.builds[0].localeCompare(y.builds[0]));
    const addressedIdx = new Set(c.entries.map((e) => e.b));
    const severity = /** @type {'high'|'medium'|'low'} */ (c.entries.map((e) => e.a.severity).sort((x, y) => SEV_ORDER[y] - SEV_ORDER[x])[0] || 'medium');
    const category = mode(c.entries.map((e) => e.a.category)) || '';
    /** @type {Map<number, number>} */ const lines = new Map();
    for (const e of c.entries) if (e.a.prdLine) lines.set(e.a.prdLine, (lines.get(e.a.prdLine) ?? 0) + 1);
    const prdLines = [...lines.entries()].map(([line, count]) => ({ line, count })).sort((x, y) => y.count - x.count || x.line - y.line);
    const topLine = prdLines[0]?.line;
    const quote = mode(c.entries.filter((e) => e.a.prdLine === topLine).map((e) => e.a.prdQuote));
    return {
      id: '',
      key: c.key,
      question: mode(c.entries.map((e) => e.a.question)) || c.key,
      category,
      severity,
      weight: SEVERITY_WEIGHT[severity],
      cosmetic: isCosmetic(category, c.toks),
      source: /** @type {'assumption'} */ ('assumption'),
      variants,
      silent: builds.map((_, i) => i).filter((i) => !addressedIdx.has(i)).map((i) => letters[i]),
      addressed: addressedIdx.size,
      diverged: variants.length > 1,
      split: splitEntropy(variants.map((v) => v.builds.length)),
      prdLines,
      prdQuote: quote,
    };
  });

  for (const p of PROBES) {
    /** @type {Map<string, number[]>} */ const vs = new Map();
    builds.forEach((b, i) => {
      const out = b.probes?.[p.name];
      if (!out) return;
      if (!vs.has(out)) vs.set(out, []);
      /** @type {number[]} */ (vs.get(out)).push(i);
    });
    if (!vs.size) continue;
    /** @type {Record<string,string>} */ const labels = OUTCOME_LABELS;
    const variants = [...vs.entries()]
      .map(([value, idx]) => ({ value, label: labels[value] ?? value, builds: idx.map((i) => letters[i]) }))
      .sort((x, y) => y.builds.length - x.builds.length || x.builds[0].localeCompare(y.builds[0]));
    const addressed = variants.reduce((a, v) => a + v.builds.length, 0);
    const done = new Set(variants.flatMap((v) => v.builds));
    forks.push({
      id: '',
      key: `probe.${p.name}`,
      question: p.question,
      category: p.category,
      severity: p.severity,
      weight: SEVERITY_WEIGHT[p.severity],
      cosmetic: false,
      source: 'probe',
      variants,
      silent: letters.filter((l) => !done.has(l)),
      addressed,
      diverged: variants.length > 1,
      split: splitEntropy(variants.map((v) => v.builds.length)),
      prdLines: [],
      prdQuote: '',
    });
  }

  return rankForks(forks);
}

/**
 * Rank: diverged first, then weight x split, then how many builds saw it.
 * Assigns stable ids F1, F2, ...
 * @param {Fork[]} forks
 */
export function rankForks(forks) {
  const sorted = [...forks].sort(
    (a, b) =>
      Number(a.cosmetic) - Number(b.cosmetic) ||
      Number(b.addressed >= 2) - Number(a.addressed >= 2) ||
      Number(b.diverged) - Number(a.diverged) ||
      b.weight * (b.split || 0.01) - a.weight * (a.split || 0.01) ||
      b.addressed - a.addressed ||
      a.key.localeCompare(b.key),
  );
  sorted.forEach((f, i) => (f.id = `F${i + 1}`));
  return sorted;
}
