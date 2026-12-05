// Terminal summary: fits 80 columns, respects NO_COLOR.
import { clip } from '../util.js';
import { isDecisionPoint } from '../score.js';

/**
 * @param {import('../report.js').Report} r
 * @param {{color?: boolean, limit?: number}} [o]
 */
export function renderTerminal(r, o = {}) {
  const c = o.color !== false;
  const b = (/** @type {string} */ s) => (c ? `\x1b[1m${s}\x1b[22m` : s);
  const v = (/** @type {string} */ s) => (c ? `\x1b[38;2;232;67;42m${s}\x1b[39m` : s);
  const d = (/** @type {string} */ s) => (c ? `\x1b[2m${s}\x1b[22m` : s);
  const e = r.entropy;
  const points = r.forks.filter(isDecisionPoint);
  const limit = o.limit ?? 10;
  const lines = [
    b(r.title),
    `Spec Entropy ${v(b(`${e.score}/100`))} ${e.label}. ${e.diverged} of ${e.points} decisions diverged, ${e.defaults} left to defaults.`,
    '',
    d(`${'Fork'.padEnd(5)} ${'Decision'.padEnd(46)} ${'Split'.padEnd(9)} ${'Sev'.padEnd(6)} PRD`),
  ];
  for (const f of points.slice(0, limit)) {
    const split = f.diverged ? f.variants.map((x) => x.builds.length).join('/') : 'agreed';
    const ref = f.source === 'probe' ? 'probe' : f.prdLines[0] ? `L${f.prdLines[0].line}` : '';
    const row = `${f.id.padEnd(5)} ${clip(f.question, 46).padEnd(46)} ${split.padEnd(9)} ${f.severity.padEnd(6)} ${ref}`;
    lines.push(f.diverged && f.severity === 'high' ? row.replace(f.id, v(f.id)) : row);
  }
  if (points.length > limit) lines.push(d(`... and ${points.length - limit} more in forks.json`));
  return `${lines.join('\n')}\n`;
}
