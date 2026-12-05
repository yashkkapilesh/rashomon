// Markdown summary: for PR comments and issues.
import { mdCell, clip } from '../util.js';
import { decisionsBlock } from '../patch.js';
import { isDecisionPoint } from '../score.js';
import { badgeMarkdown } from './badge.js';

/**
 * @param {import('../report.js').Report} r
 */
export function renderMarkdown(r) {
  const e = r.entropy;
  const points = r.forks.filter(isDecisionPoint);
  const out = [
    `# ${mdCell(r.title)}`,
    '',
    badgeMarkdown(r),
    '',
    `**Spec Entropy ${e.score}/100 (${e.label}).** ${mdCell(r.subtitle)}`,
    '',
    `${e.diverged} of ${e.points} decision points diverged across ${r.builds.filter((b) => b.ok).length} builds. ${e.defaults} cosmetic choices were left to defaults and not scored.`,
    '',
    '## Ranked forks',
    '',
    '| Fork | Decision | Variants (builds) | Severity | PRD |',
    '| --- | --- | --- | --- | --- |',
    ...points.map(
      (f) =>
        `| ${f.id} | ${mdCell(f.question)} | ${f.diverged ? mdCell(f.variants.map((v) => `${clip(v.label, 40)} (${v.builds.join('')})`).join('; ')) : 'agreed'} | ${f.severity} | ${f.source === 'probe' ? 'probe' : f.prdLines[0] ? `L${f.prdLines[0].line}` : ''} |`,
    ),
    '',
  ];
  if (r.patch.length) {
    out.push('## Suggested PRD patch', '', 'Placeholders use the most common build choice. Replace each with the call you want.', '', '```markdown', decisionsBlock(r.patch).trimEnd(), '```', '');
  }
  out.push('## Provenance', '', mdCell(r.provenance), '', 'Low entropy means consistent, not correct.', '', '<sub>rashomon, part of the PM tools family: https://github.com/yashkkapilesh/rashomon</sub>', '');
  return out.join('\n');
}
