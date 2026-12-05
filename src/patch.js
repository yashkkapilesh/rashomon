// A suggested PRD patch that pins each diverged fork.
import { isDecisionPoint } from './score.js';

/**
 * @typedef {import('./cluster.js').Fork} Fork
 * @typedef {object} PatchItem
 * @property {string} fork      fork id
 * @property {number|null} line PRD line to amend
 * @property {string} quote     PRD sentence (empty unless spec text is included)
 * @property {string} question
 * @property {{label: string, builds: string[]}[]} options
 * @property {boolean} majority  at least two builds shared the leading answer
 * @property {string} pin       a sentence to add, using the most common choice as the placeholder
 */

/**
 * Turn a question into a pinned statement stem: "What is the largest loan?" -> "Largest loan".
 * @param {string} q
 */
export function stem(q) {
  let s = String(q || '').trim().replace(/\?+$/, '');
  s = s.replace(/^(what|which|how|when|where|who|is|are|does|do|should|can|will)\s+(is|are|does|do|should|happens|the|a)?\s*/i, '');
  s = s.replace(/^(the|a|an)\s+/i, '');
  return s ? s[0].toUpperCase() + s.slice(1) : 'Decision';
}

/**
 * @param {Fork[]} forks
 * @param {{includeSpec?: boolean, lines?: string[]}} [o]
 * @returns {PatchItem[]}
 */
export function buildPatch(forks, o = {}) {
  return forks
    .filter((f) => isDecisionPoint(f) && f.diverged)
    .map((f) => {
      const line = f.prdLines[0]?.line ?? null;
      const quote = o.includeSpec ? (line && o.lines?.[line - 1]?.trim()) || f.prdQuote : '';
      return {
        fork: f.id,
        line,
        quote,
        question: f.question,
        options: f.variants.map((v) => ({ label: v.label, builds: v.builds })),
        majority: f.variants[0].builds.length > 1,
        pin:
          f.variants[0].builds.length > 1
            ? `${f.question} ${f.variants[0].label}.`
            : `${f.question} [decide: ${f.variants.slice(0, 3).map((v) => v.label).join(' / ')}${f.variants.length > 3 ? ' / ...' : ''}].`,
      };
    });
}

/**
 * The "Decisions" block a PM can paste at the end of the PRD, one line per fork.
 * @param {PatchItem[]} items
 */
export function decisionsBlock(items) {
  if (!items.length) return '';
  return ['## Decisions', '', ...items.map((p) => `- ${p.pin}${p.line ? ` (pins line ${p.line})` : ''}`), ''].join('\n');
}
