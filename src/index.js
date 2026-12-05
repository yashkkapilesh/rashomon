// Public API (browser-safe core + renderers).
export * from './contract.js';
export * from './normalize.js';
export { clusterForks, rankForks, splitEntropy } from './cluster.js';
export { specEntropy, band, BANDS, isDecisionPoint } from './score.js';
export { buildPatch, decisionsBlock, stem } from './patch.js';
export { buildReport, finding } from './report.js';
export { PROBES, OUTCOME_LABELS, classifyResult, classifyFirstScreen } from './probes.js';
export { VERSION } from './version.js';
