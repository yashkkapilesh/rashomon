import { enhanceHtml } from './presentation.js';
// Self-contained HTML report. No scripts; strict CSP; every string escaped.
import { esc, clip } from '../util.js';
import { fontFaces, SANS, MONO } from './fonts.js';
import { C } from './theme.js';
import { decisionsBlock } from '../patch.js';
import { isDecisionPoint } from '../score.js';

/**
 * @typedef {import('../report.js').Report} Report
 * @typedef {import('../cluster.js').Fork} Fork
 */

export const CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:";

const CSS = `
:root{--paper:${C.paper};--ink:${C.ink};--ink2:${C.ink2};--rule:${C.rule};--field:${C.field};--onf:${C.onField};--onf2:${C.onField2};--frule:${C.fieldRule};--verm:${C.vermilion};--vink:${C.vermilionInk};--tint:#F6F5F2;--sans:${SANS};--mono:${MONO}}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--paper:${C.night};--ink:${C.nightInk};--ink2:${C.nightInk2};--rule:${C.nightRule};--field:${C.fieldDeep};--vink:#FF7A5C;--tint:#1A1A1A}}
:root[data-theme=dark]{--paper:${C.night};--ink:${C.nightInk};--ink2:${C.nightInk2};--rule:${C.nightRule};--field:${C.fieldDeep};--vink:#FF7A5C;--tint:#1A1A1A}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font:400 16px/1.55 var(--sans);font-feature-settings:"tnum" 0}
.wrap{max-width:1120px;margin:0 auto;padding:0 max(5vw,16px)}
.band{background:var(--field);color:var(--onf);padding:32px 0 32px}
.meta{margin:0 0 24px;color:var(--onf2);font-size:13px}
.meta b{color:var(--onf);font-weight:700}
h1{font-size:clamp(34px,4.4vw,48px);line-height:1.05;letter-spacing:-0.02em;font-weight:800;margin:0 0 16px;max-width:20ch}
.lede{margin:0;max-width:62ch;color:var(--onf2)}
.figs{display:flex;flex-wrap:wrap;align-items:flex-end;gap:24px 0;margin:24px 0 0}
.fig{padding:0 32px;border-left:1px solid var(--frule);min-width:0}
.fig:first-child{padding-left:0;border-left:0}
.fig .n{display:block;font-size:44px;line-height:1;font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:-0.02em}
.fig .l{display:block;margin-top:8px;font-size:13px;color:var(--onf2)}
.fig.hero .n{font-size:clamp(80px,9vw,104px);font-weight:900;color:var(--verm);letter-spacing:-0.04em}
.fig.hero .n small{font-size:24px;font-weight:700;color:var(--onf2);letter-spacing:0;margin-left:6px}
.sheet{background:var(--field);color:var(--onf);padding:0 0 48px}
.sheet h2{margin:0 0 8px;padding-top:32px;border-top:1px solid var(--frule)}
.sheet h2{color:var(--onf)}
.sheet .note{color:var(--onf2)}
.strip{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:12px;margin:0 0 8px}
.frame{min-width:0;margin:0}
.frame .pic{aspect-ratio:2/3;background:#0C0D10;border:1px solid var(--frule);overflow:hidden;display:flex;align-items:center;justify-content:center}
.frame img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}
.frame .ph{font-size:56px;font-weight:900;color:var(--frule)}
.frame figcaption{display:flex;gap:8px;align-items:baseline;margin-top:8px;font-size:13px;color:var(--onf2);min-width:0}
.frame figcaption b{color:var(--onf);font-size:16px}
.frame figcaption span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
table.testimony{border-collapse:separate;border-spacing:12px 6px;margin:0 -12px;width:calc(100% + 24px);table-layout:fixed;min-width:720px}
.testimony th{font-weight:400;text-align:left;font-size:13px;color:var(--onf2);vertical-align:bottom;padding:12px 0 0}
.testimony th.q{width:28%;color:var(--onf);font-size:15px;font-weight:700;vertical-align:middle;padding:0;line-height:1.3}
.testimony th.q small{display:block;font-weight:400;font-size:13px;color:var(--onf2);margin-top:2px}
.testimony td{padding:8px 10px;font-size:13px;line-height:1.3;vertical-align:middle;height:56px;overflow-wrap:anywhere}
.testimony td.same{background:var(--onf);color:#16171C}
.testimony td.diff{background:var(--verm);color:#fff;font-weight:700}
.testimony td.silent{border:1px dashed var(--frule);color:var(--onf2)}
.key{display:flex;flex-wrap:wrap;gap:8px 24px;margin:16px 0 0;font-size:13px;color:var(--onf2)}
.key i{display:inline-block;width:12px;height:12px;margin-right:8px;vertical-align:-1px}
.key .s{background:var(--onf)}.key .d{background:var(--verm)}.key .x{border:1px dashed var(--onf2)}
main{padding:16px 0 32px}
h2{font-size:24px;font-weight:700;line-height:1.2;letter-spacing:-0.01em;margin:48px 0 8px}
.note{margin:0 0 24px;color:var(--ink2);max-width:70ch}
table.forks{width:100%;border-collapse:collapse;min-width:640px}
.forks th{font-size:13px;font-weight:400;color:var(--ink2);text-align:left;padding:8px 12px 8px 0;border-bottom:1px solid var(--ink)}
.forks td{padding:14px 12px 14px 0;border-bottom:1px solid var(--rule);vertical-align:top}
.forks .r{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.forks .id{font-weight:700;width:3.5em}
.forks .ln{font-family:var(--mono);font-size:13px;white-space:nowrap}
.bar{display:flex;gap:2px;width:120px;height:12px;margin-top:5px}
.bar span{display:block;height:100%;min-width:0;background:var(--ink)}
.bar span+span,.bar span.d{background:var(--verm)}
.bar span.sil{background:none;border:1px dashed var(--ink2)}
.sev{font-size:13px}
.sev.high{color:var(--vink);font-weight:700}
.fork{border-top:1px solid var(--rule);padding:24px 0;display:grid;grid-template-columns:72px minmax(0,1fr);gap:0 16px}
.fork .fid{font-size:24px;font-weight:800;line-height:1.2}
.fork h3{font-size:18px;line-height:1.3;margin:0 0 4px;font-weight:700}
.fork .src{margin:0 0 12px;font-size:13px;color:var(--ink2)}
.fork .src code,.mono{font-family:var(--mono);font-size:13px}
.fork blockquote{margin:0 0 12px;padding:0 0 0 12px;border-left:2px solid var(--ink);max-width:70ch}
.fork ul{list-style:none;margin:0 0 12px;padding:0}
.fork li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px;padding:6px 0;border-bottom:1px solid var(--rule);max-width:760px}
.fork li .w{font-family:var(--mono);font-size:13px;color:var(--ink2);white-space:nowrap}
.fork li.top .c{font-weight:700}
.fork .pin{margin:0;max-width:70ch}
.fork .pin b{color:var(--vink)}
pre{margin:0;padding:16px;background:var(--tint);border:1px solid var(--rule);font:400 13px/1.6 var(--mono);white-space:pre-wrap;overflow-wrap:anywhere}
.cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 48px}
.plain{list-style:none;padding:0;margin:0}
.plain li{padding:10px 0;border-bottom:1px solid var(--rule)}
.plain li small{display:block;color:var(--ink2);font-size:13px}
table.builds{width:100%;border-collapse:collapse;min-width:560px}
.builds th{font-size:13px;font-weight:400;color:var(--ink2);text-align:left;padding:8px 12px 8px 0;border-bottom:1px solid var(--ink)}
.builds td{padding:10px 12px 10px 0;border-bottom:1px solid var(--rule);vertical-align:top}
.builds .r{text-align:right;font-variant-numeric:tabular-nums}
.bad{color:var(--vink);font-weight:700}
footer{border-top:1px solid var(--rule);margin-top:56px;padding:24px 0 40px;font-size:13px;color:var(--ink2)}
footer p{margin:0 0 4px}
footer b{color:var(--ink);font-weight:700}
@media (max-width:760px){.fig{padding:0 20px}.fig .n{font-size:34px}.cols{grid-template-columns:minmax(0,1fr)}.fork{grid-template-columns:minmax(0,1fr)}.fork .fid{font-size:16px}}
@media (max-width:520px){.strip{grid-template-columns:repeat(3,minmax(0,1fr))}.frame figcaption span{white-space:normal;overflow-wrap:anywhere}.figs .fig:not(.hero){flex:1 1 40%;padding:0 0 0 16px;border-left:1px solid var(--frule)}.figs .fig.hero{flex:1 1 100%}.fig.hero{border-left:0}}

/* Inspect each witness without scripts or changing the offline report contract. */
.strip{display:flex;overflow-x:auto;gap:16px;padding-bottom:16px;scroll-snap-type:x proximity}
.frame{flex:1 0 170px;max-width:220px;scroll-snap-align:start}
.frame:has(.witness-preview[open]){flex-basis:min(85vw,600px);max-width:600px}
.witness-preview summary{list-style:none;cursor:zoom-in;border:1px solid var(--frule);border-radius:4px;overflow:hidden}
.witness-preview summary::-webkit-details-marker{display:none}
.witness-preview[open] summary{cursor:zoom-out}
.witness-preview[open] .pic{aspect-ratio:auto}
.witness-preview[open] .pic img{height:auto}
.preview-control{display:flex;align-items:center;min-height:44px;padding:8px 12px;background:var(--field);color:var(--onf);font-size:13px}
.preview-note{font-size:13px;line-height:1.5;color:var(--onf2);margin:10px 0 0}
.frame figcaption{align-items:flex-start}.frame figcaption span{white-space:normal;overflow-wrap:anywhere}
.scroll:focus-visible,summary:focus-visible,a:focus-visible{outline:2px solid currentColor;outline-offset:4px}
.fork .c{overflow-wrap:anywhere}.fork li{grid-template-columns:minmax(0,1fr) auto}
@media(max-width:520px){.frame{flex-basis:72vw;max-width:300px}.fork li{grid-template-columns:1fr;gap:4px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto!important}}
@media print{.strip{display:grid;grid-template-columns:repeat(3,1fr);overflow:visible}.frame{max-width:none}.witness-preview .pic{aspect-ratio:auto}.witness-preview img{height:auto}.preview-control,.preview-note{display:none}.fork{break-inside:avoid}}
`;

/**
 * @param {Fork} f
 * @param {string[]} letters
 */
function splitBar(f, letters) {
  const lead = f.variants[0].builds.length > 1;
  const segs = f.variants.map((v, i) => `<span${i === 0 && !lead ? ' class="d"' : ''} style="flex:${v.builds.length} 1 0"></span>`).join('');
  const sil = f.silent.length ? `<span class="sil" style="flex:${f.silent.length} 1 0"></span>` : '';
  return `<div class="bar" aria-hidden="true">${segs}${sil}</div>`;
}

/** @param {Fork} f */
const splitText = (f) => f.variants.map((v) => v.builds.length).join(' / ') + (f.silent.length ? ` (+${f.silent.length} silent)` : '');

/** @param {Fork} f */
function lineRef(f) {
  if (f.source === 'probe') return 'probe';
  const l = f.prdLines[0]?.line;
  return l ? `L${l}` : 'none';
}

/**
 * @param {Report} r
 * @param {Fork} f
 */
function forkDetail(r, f) {
  const l = f.prdLines[0]?.line;
  const src =
    f.source === 'probe'
      ? 'Observed by the sandbox probe, not self-reported.'
      : l
        ? `Triggered by PRD line <code>${l}</code>${f.prdLines.length > 1 ? ` (also ${f.prdLines.slice(1, 4).map((p) => `<code>${p.line}</code>`).join(', ')})` : ''}.`
        : 'No build cited a PRD line.';
  const quote = r.includeSpec && f.prdQuote ? `<blockquote>${esc(f.prdQuote)}</blockquote>` : '';
  const vs = f.variants
    .map((v, i) => `<li class="${i === 0 && v.builds.length > 1 ? 'top' : ''}"><span class="c">${esc(v.label)}</span><span class="w">${esc(v.builds.join(' '))}</span></li>`)
    .join('');
  const sil = f.silent.length ? `<li><span class="c" style="color:var(--ink2)">Not addressed</span><span class="w">${esc(f.silent.join(' '))}</span></li>` : '';
  const p = r.patch.find((x) => x.fork === f.id);
  const pin = p ? `<p class="pin"><b>Pin it.</b> ${esc(p.pin)} <span style="color:var(--ink2)">${p.majority ? 'The most common answer, offered as a placeholder, not a recommendation.' : 'No two builds agreed, so there is no default to offer. Pick one.'}</span></p>` : '';
  return `<article class="fork" id="${esc(f.id)}"><div class="fid">${esc(f.id)}</div><div style="min-width:0"><h3>${esc(f.question)}</h3><p class="src">${esc(f.severity)} severity, ${esc(f.category || 'behavior')}. ${src}</p>${quote}<ul>${vs}${sil}</ul>${pin}</div></article>`;
}

/**
 * @param {Report} r
 * @param {{generatedNote?: string}} [o]
 * @returns {string}
 */
function rawRenderHtml(r, o = {}) {
  const e = r.entropy;
  const builds = r.builds.filter((b) => b.ok);
  const letters = builds.map((b) => b.label);
  const points = r.forks.filter(isDecisionPoint);
  const diverged = points.filter((f) => f.diverged);
  const agreed = points.filter((f) => !f.diverged);
  const defaults = r.forks.filter((f) => f.cosmetic);
  const solo = r.forks.filter((f) => !f.cosmetic && f.addressed < 2);

  const figs = [
    `<div class="fig hero"><span class="n">${e.score}<small>/100</small></span><span class="l">Spec Entropy, ${esc(e.label)}</span></div>`,
    `<div class="fig"><span class="n">${e.diverged}<small style="font-size:20px;color:var(--onf2)"> of ${e.points}</small></span><span class="l">decisions diverged</span></div>`,
    `<div class="fig"><span class="n">${e.bySeverity.high}</span><span class="l">high-severity forks</span></div>`,
    `<div class="fig"><span class="n">${builds.length}</span><span class="l">independent builds</span></div>`,
    `<div class="fig"><span class="n">${e.defaults}</span><span class="l">left to defaults</span></div>`,
  ].join('');

  const frames = builds
    .map((b) => {
      const pic = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(b.shot) ? `<img src="${b.shot}" alt="Screenshot of build ${esc(b.label)}">` : `<span class="ph" aria-hidden="true">${esc(b.label)}</span>`;
      const preview = pic.startsWith('<img')
        ? `<details class="witness-preview"><summary><span class="pic">${pic}</span><span class="preview-control">Inspect build ${esc(b.label)}</span></summary><p class="preview-note">Full recorded screenshot. Scroll horizontally to compare other builds.</p></details>`
        : `<div class="pic">${pic}</div>`;
      return `<figure class="frame">${preview}<figcaption><b>${esc(b.label)}</b><span>${esc(b.agent || b.id)}</span></figcaption></figure>`;
    })
    .join('');

  const rows = diverged
    .slice(0, 8)
    .map((f) => {
      const top = f.variants[0].builds.length > 1 ? f.variants[0] : null;
      const cells = builds
        .map((b) => {
          const v = f.variants.find((vv) => vv.builds.includes(b.label));
          if (!v) return '<td class="silent">silent</td>';
          return `<td class="${v === top ? 'same' : 'diff'}">${esc(clip(v.label, 48))}</td>`;
        })
        .join('');
      return `<tr><th class="q" scope="row">${esc(clip(f.question, 90))}<small>${esc(f.id)}, ${esc(f.severity)}, ${esc(lineRef(f))}</small></th>${cells}</tr>`;
    })
    .join('');

  const testimony = rows
    ? `<div class="scroll" role="region" aria-label="Build decision comparison" tabindex="0"><table class="testimony"><thead><tr><th class="q"></th>${builds.map((b) => `<th scope="col">Witness ${esc(b.label)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div><p class="key"><span><i class="s"></i>most common answer</span><span><i class="d"></i>a different answer</span><span><i class="x"></i>did not address it</span></p>`
    : '<p class="note">No diverging testimony.</p>';

  const forkRows = points
    .map(
      (f) =>
        `<tr><td class="id"><a href="#${esc(f.id)}" style="color:inherit">${esc(f.id)}</a></td><td style="min-width:0">${esc(f.question)}</td><td>${f.diverged ? splitBar(f, letters) : '<span class="sev">agreed</span>'}</td><td class="r">${esc(splitText(f))}</td><td class="sev ${esc(f.severity)}">${esc(f.severity)}</td><td class="ln">${esc(lineRef(f))}</td></tr>`,
    )
    .join('');

  const patchText = decisionsBlock(r.patch);
  const patch = r.patch.length
    ? `<h2>Suggested PRD patch</h2><p class="note">Paste this at the end of the PRD, replace each placeholder with the call you actually want, and run rashomon again. The score should fall.</p><pre>${esc(patchText)}</pre>`
    : '';

  const defaultsList = defaults.length
    ? `<ul class="plain">${defaults.map((f) => `<li>${esc(f.question)}<small>${f.variants.length} variant${f.variants.length === 1 ? '' : 's'}: ${esc(clip(f.variants.map((v) => v.label).join('; '), 120))}</small></li>`).join('')}</ul>`
    : '<p class="note">None reported.</p>';
  const soloList = solo.length
    ? `<ul class="plain">${solo.slice(0, 12).map((f) => `<li>${esc(f.question)}<small>Only ${esc(f.variants[0]?.builds.join(''))}: ${esc(clip(f.variants[0]?.label, 100))}</small></li>`).join('')}${solo.length > 12 ? `<li><small>and ${solo.length - 12} more in forks.json</small></li>` : ''}</ul>`
    : '<p class="note">None.</p>';

  const buildRows = r.builds
    .map(
      (b) =>
        `<tr><td><b>${esc(b.label)}</b></td><td class="mono" style="overflow-wrap:anywhere">${esc(b.id)}</td><td>${esc(b.agent || 'unknown')}</td><td>${b.ok ? 'met' : `<span class="bad">failed</span> ${esc(clip(b.errors[0] || '', 80))}`}</td><td class="r">${b.assumptions}</td><td class="r">${b.warnings.length}</td></tr>`,
    )
    .join('');

  const specLine = r.spec.hash ? `spec <span class="mono">${esc(r.spec.hash.slice(0, 12))}</span>${r.spec.lines ? `, ${r.spec.lines} lines` : ''}` : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="color-scheme" content="light dark">
<title>${esc(`Spec Entropy ${e.score}/100: ${r.title}`)}</title>
<style>${fontFaces()}${CSS}</style>
</head>
<body>
<header class="band"><div class="wrap">
<p class="meta"><b>rashomon</b> Spec Entropy report${specLine ? `, ${specLine}` : ''}</p>
<h1>${esc(r.title)}</h1>
<p class="lede">${esc(r.subtitle)} Cosmetic choices are left out of the score.</p>
<div class="figs">${figs}</div>
</div></header>
<section class="sheet" aria-labelledby="sheet-h"><div class="wrap">
<h2 id="sheet-h">The witnesses</h2>
<p class="note">Each build read the same PRD alone. Where their testimony differs, the spec left the call open.</p>
<div class="strip" style="--n:${Math.max(1, builds.length)}">${frames}</div>
${testimony}
</div></section>
<main class="wrap">
<h2>Ranked forks</h2>
<p class="note">${e.points} decision points where at least two builds made a call, ranked by severity and how evenly the builds split. ${agreed.length} of them agreed.</p>
<div class="scroll"><table class="forks"><thead><tr><th>Fork</th><th>Decision</th><th>Split</th><th class="r">Builds</th><th>Severity</th><th>PRD</th></tr></thead><tbody>${forkRows}</tbody></table></div>
<h2>What each build decided</h2>
<p class="note">${r.includeSpec ? 'PRD sentences are quoted because this report was rendered with spec text included.' : 'PRD text is left out of this report by default; line numbers point into your copy. Render with --include-spec to quote it.'}</p>
${points.map((f) => forkDetail(r, f)).join('')}
${patch}
<div class="cols">
<section><h2>Left to defaults</h2><p class="note">Styling and stack choices. They differ, and that is fine; they are not counted.</p>${defaultsList}</section>
<section><h2>Noticed by one witness</h2><p class="note">Decisions only one build reported. Not scored, but worth a look.</p>${soloList}</section>
</div>
<h2>How these builds were produced</h2>
<p class="note">${esc(r.provenance)} Low entropy means the builds were consistent, not that they were correct.</p>
<div class="scroll"><table class="builds"><thead><tr><th>Witness</th><th>Folder</th><th>Agent</th><th>Contract</th><th class="r">Assumptions</th><th class="r">Warnings</th></tr></thead><tbody>${buildRows}</tbody></table></div>
<footer><p><b>rashomon</b> Part of the PM tools family github.com/yashkkapilesh/rashomon</p><p>${esc(o.generatedNote || 'Generated locally. Nothing in this report was sent anywhere.')}</p></footer>
</main>
</body>
</html>
`;
}

export function renderHtml(r, o = {}) { return enhanceHtml(rawRenderHtml(r, o)); }
