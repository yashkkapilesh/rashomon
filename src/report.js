// Assemble the report model every renderer reads.
import { clusterForks } from './cluster.js';
import { specEntropy } from './score.js';
import { buildPatch } from './patch.js';
import { witness } from './util.js';
import { VERSION } from './version.js';

/**
 * @typedef {import('./cluster.js').Build} Build
 * @typedef {import('./cluster.js').Fork} Fork
 * @typedef {object} BuildInfo
 * @property {string} id
 * @property {string} label
 * @property {string} agent
 * @property {boolean} ok
 * @property {number} assumptions
 * @property {string[]} errors
 * @property {string[]} warnings
 * @property {string} shot      data URI or '' (filled by the node layer)
 * @property {Record<string,string>} probes
 */

/**
 * @typedef {object} Report
 * @property {string} tool
 * @property {string} version
 * @property {string} title
 * @property {string} subtitle
 * @property {string} provenance   exactly how the builds were produced
 * @property {{hash: string, lines: number, name: string, text: string[]}} spec  text only when includeSpec
 * @property {boolean} includeSpec
 * @property {BuildInfo[]} builds
 * @property {Fork[]} forks
 * @property {import('./score.js').Entropy} entropy
 * @property {import('./patch.js').PatchItem[]} patch
 * @property {string} runId
 */

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
/** @param {number} n */
export const word = (n) => WORDS[n] ?? String(n);

/**
 * The finding, as the report title.
 * @param {import('./score.js').Entropy} e
 * @param {number} n
 */
export function finding(e, n) {
  if (!e.points) return `${word(n)} builds, too little overlap to compare`;
  if (!e.diverged) return `${word(n)} builds made the same ${e.points} calls`;
  return `${word(n)} builds split on ${e.diverged} of ${e.points} decisions`;
}

/**
 * @param {(Build & {errors?: string[], warnings?: string[], shot?: string})[]} builds
 * @param {{specText?: string, specName?: string, specHash?: string, includeSpec?: boolean, provenance?: string, runId?: string, aliases?: Record<string,string>, threshold?: number}} [o]
 * @returns {Report}
 */
export function buildReport(builds, o = {}) {
  const labelled = builds.map((b, i) => ({ ...b, label: b.label || witness(i) }));
  const usable = labelled.filter((b) => b.ok !== false);
  const forks = clusterForks(usable, { aliases: o.aliases, threshold: o.threshold });
  const entropy = specEntropy(forks);
  const lines = String(o.specText ?? '').split(/\r?\n/);
  const includeSpec = !!o.includeSpec;
  const patch = buildPatch(forks, { includeSpec, lines });
  if (!includeSpec) for (const f of forks) f.prdQuote = '';
  return {
    tool: 'rashomon',
    version: VERSION,
    title: finding(entropy, usable.length),
    subtitle: entropy.verdict,
    provenance: o.provenance || 'Builds read from a run folder.',
    spec: { hash: o.specHash || '', lines: o.specText ? lines.length : 0, name: o.specName || '', text: includeSpec ? lines : [] },
    includeSpec,
    builds: labelled.map((b) => ({
      id: b.id,
      label: b.label,
      agent: b.agent || '',
      ok: b.ok !== false,
      assumptions: (b.assumptions || []).length,
      errors: b.errors || [],
      warnings: b.warnings || [],
      shot: b.shot || '',
      probes: b.probes || {},
    })),
    forks,
    entropy,
    patch,
    runId: o.runId || '',
  };
}
