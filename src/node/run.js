// Re-render a run folder: load builds, probe them if possible, cluster, write every output.
import { existsSync, readFileSync } from 'node:fs';
import { join, basename, resolve } from 'node:path';
import { buildReport } from '../report.js';
import { renderHtml, renderCard, renderMarkdown, renderJson, badgeMarkdown, badgeUrl } from '../render/index.js';
import { decisionsBlock } from '../patch.js';
import { loadBuilds, readText, specHash, write } from './files.js';
import { loadPlaywright } from './playwright.js';
import { probeAll, svgToPng } from './probe.js';
import { runJudge } from './judge.js';
import { mdCell } from '../util.js';

/**
 * @param {string} runDir
 */
export function readRunMeta(runDir) {
  const f = join(runDir, 'run.json');
  if (!existsSync(f)) return {};
  try {
    const v = JSON.parse(readFileSync(f, 'utf8'));
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

/**
 * The PM's patch file: local only, so it quotes the PRD lines it amends.
 * @param {import('../report.js').Report} r
 * @param {string[]} lines
 */
export function patchMarkdown(r, lines) {
  const out = [`# Suggested PRD patch`, '', `Spec Entropy ${r.entropy.score}/100 (${r.entropy.label}). ${r.patch.length} fork${r.patch.length === 1 ? '' : 's'} to pin.`, '', 'Each placeholder is the most common build choice. That makes it popular, not right: replace it with the call you actually want. This file quotes your PRD; keep it local.', ''];
  for (const p of r.patch) {
    const q = p.line && lines[p.line - 1] ? lines[p.line - 1].trim() : '';
    out.push(`## ${p.fork}: ${mdCell(p.question)}`, '');
    if (p.line) out.push(`Line ${p.line}${q ? `: "${mdCell(q)}"` : ''}`, '');
    out.push(...p.options.map((o) => `- ${mdCell(o.label)} (builds ${o.builds.join(', ')})`), '', `Add: ${mdCell(p.pin)}`, '');
  }
  out.push('## Paste at the end of the PRD', '', '```markdown', decisionsBlock(r.patch).trimEnd() || '(nothing to pin)', '```', '');
  return out.join('\n');
}

/**
 * @param {string} runDir
 * @param {{prd?: string, includeSpec?: boolean, probe?: 'auto'|'force'|'off', png?: boolean, write?: boolean, outDir?: string, judge?: import('./providers.js').Agent|null, env?: Record<string,string|undefined>, transport?: import('./providers.js').Transport, log?: (s: string) => void, provenance?: string}} [o]
 */
export async function reportRun(runDir, o = {}) {
  const dir = resolve(runDir);
  if (!existsSync(dir)) throw new Error(`no run folder at ${runDir}`);
  const log = o.log ?? (() => {});
  const meta = readRunMeta(dir);
  const specFile = o.prd ? resolve(o.prd) : join(dir, 'spec.md');
  const specText = existsSync(specFile) ? readText(specFile) : '';
  const lines = specText ? specText.replace(/\r\n/g, '\n').split('\n') : [];
  let builds = loadBuilds(dir, { prdLines: lines.length || undefined });
  if (!builds.length) throw new Error(`no build-1, build-2, ... folders in ${runDir}`);

  const pw = o.probe === 'off' && o.png === false ? null : loadPlaywright();
  let probed = 0;
  if (pw && o.probe !== 'off') {
    const todo = builds.filter((b) => b.hasHtml && (o.probe === 'force' || !existsSync(join(b.dir, 'probes.json'))));
    if (todo.length) {
      log(`probing ${todo.length} build(s) offline`);
      await probeAll(pw, todo.map((b) => b.dir));
      probed = todo.length;
      builds = loadBuilds(dir, { prdLines: lines.length || undefined });
    }
  }

  let aliases;
  if (o.judge) {
    log(`asking the judge (${o.judge.provider}) to merge equivalent keys`);
    aliases = await runJudge(o.judge, builds.filter((b) => b.ok), { env: o.env ?? {}, transport: o.transport });
  }

  const report = buildReport(builds, {
    specText,
    specName: specText ? basename(specFile) : '',
    specHash: meta.specHash || (specText ? specHash(specText) : ''),
    includeSpec: !!o.includeSpec,
    provenance: o.provenance || meta.provenance,
    runId: meta.id || basename(dir),
    aliases,
  });

  if (o.write === false) return { report, files: { html: '', card: '', json: '', md: '', badge: '', patch: '', png: '' }, probed, playwright: !!pw };
  const out = resolve(o.outDir || dir);
  const files = {
    html: join(out, 'report.html'),
    card: join(out, 'card.svg'),
    json: join(out, 'forks.json'),
    md: join(out, 'report.md'),
    badge: join(out, 'badge.md'),
    patch: join(out, 'patch.md'),
    png: '',
  };
  write(files.html, renderHtml(report));
  const svg = renderCard(report);
  write(files.card, svg);
  write(files.json, renderJson(report));
  write(files.md, renderMarkdown(report));
  write(files.badge, `${badgeMarkdown(report)}\n\n${badgeUrl(report)}\n`);
  write(files.patch, patchMarkdown(report, lines));
  if (pw && o.png !== false) {
    files.png = join(out, 'card.png');
    await svgToPng(pw, svg, files.png);
  }
  return { report, files, probed, playwright: !!pw };
}
