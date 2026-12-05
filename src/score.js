// Spec Entropy: the severity-weighted share of decision points where builds diverged.

/**
 * @typedef {import('./cluster.js').Fork} Fork
 * @typedef {object} Entropy
 * @property {number} score         0..100
 * @property {string} label         consistent | drifting | divergent | fractured
 * @property {string} verdict       one sentence
 * @property {number} points        decision points counted
 * @property {number} diverged      decision points that diverged
 * @property {number} weightTotal
 * @property {number} weightDiverged
 * @property {number} defaults      cosmetic forks (excluded, "left to defaults")
 * @property {number} solo          decisions only one build addressed (excluded)
 * @property {{high: number, medium: number, low: number}} bySeverity  diverged counts
 */

export const BANDS = [
  { max: 19, label: 'consistent', verdict: 'The builds mostly agree. That makes the spec consistent, not correct.' },
  { max: 44, label: 'drifting', verdict: 'The builds agree on the core but drift on several decisions.' },
  { max: 69, label: 'divergent', verdict: 'The builds diverge on most decisions the spec left open.' },
  { max: 100, label: 'fractured', verdict: 'Same PRD, different products. The spec leaves the important calls to whoever builds it.' },
];

/**
 * A fork counts as a decision point when it is not cosmetic and at least two builds addressed it.
 * @param {Fork} f
 */
export const isDecisionPoint = (f) => !f.cosmetic && f.addressed >= 2;

/**
 * @param {number} score
 */
export function band(score) {
  return BANDS.find((b) => score <= b.max) ?? BANDS[BANDS.length - 1];
}

/**
 * @param {Fork[]} forks
 * @returns {Entropy}
 */
export function specEntropy(forks) {
  const points = forks.filter(isDecisionPoint);
  let wt = 0;
  let wd = 0;
  const bySeverity = { high: 0, medium: 0, low: 0 };
  for (const f of points) {
    wt += f.weight;
    if (f.diverged) {
      wd += f.weight;
      bySeverity[f.severity]++;
    }
  }
  const score = wt ? Math.round((100 * wd) / wt) : 0;
  const b = band(score);
  return {
    score,
    label: b.label,
    verdict: points.length ? b.verdict : 'Not enough overlapping decisions to measure. Add builds or check the assumptions files.',
    points: points.length,
    diverged: points.filter((f) => f.diverged).length,
    weightTotal: wt,
    weightDiverged: wd,
    defaults: forks.filter((f) => f.cosmetic).length,
    solo: forks.filter((f) => !f.cosmetic && f.addressed < 2).length,
    bySeverity,
  };
}
