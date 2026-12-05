// shields.io static badge for a README.

/** @param {string} s */
const shield = (s) => encodeURIComponent(s.replace(/-/g, '--').replace(/_/g, '__'));

/**
 * @param {import('../report.js').Report} r
 */
export function badgeUrl(r) {
  const color = r.entropy.score < 20 ? '1F9D55' : r.entropy.score < 45 ? '555555' : 'E8432A';
  return `https://img.shields.io/badge/${shield('spec entropy')}-${shield(`${r.entropy.score}/100 ${r.entropy.label}`)}-${color}`;
}

/**
 * @param {import('../report.js').Report} r
 */
export function badgeMarkdown(r) {
  return `[![Spec Entropy ${r.entropy.score}/100 ${r.entropy.label}](${badgeUrl(r)})](https://github.com/yashkkapilesh/rashomon)`;
}
