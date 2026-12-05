// Share card, 1200x630 SVG: the contact sheet of witnesses and where their testimony splits.
import { esc, clip } from '../util.js';
import { fontFaces, SANS } from './fonts.js';
import { C } from './theme.js';
import { fit } from './text.js';

/**
 * @typedef {import('../report.js').Report} Report
 */

/**
 * Frame for one witness: screenshot if we have one, else the witness letter.
 * @param {import('../report.js').BuildInfo} b
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {string} id
 */
function frame(b, x, y, w, h, id) {
  const label = `<text x="${x}" y="${y + h + 22}" font-size="15" font-weight="700" fill="${C.onField}">${esc(b.label)}</text>`;
  if (b.shot && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(b.shot)) {
    return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.paper}"/><image href="${b.shot}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMin slice" clip-path="url(#${id})"/><rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" fill="none" stroke="${C.fieldRule}"/>${label}`;
  }
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.fieldDeep}" stroke="${C.fieldRule}"/><text x="${x + w / 2}" y="${y + h / 2 + 22}" text-anchor="middle" font-size="64" font-weight="900" fill="${C.fieldRule}">${esc(b.label)}</text>${label}`;
}

/**
 * @param {Report} r
 * @returns {string}
 */
export function renderCard(r) {
  const W = 1200;
  const H = 630;
  const M = 64;
  const e = r.entropy;
  const builds = r.builds.filter((b) => b.ok).slice(0, 6);
  const n = Math.max(1, builds.length);

  // Left column: number, label, finding.
  const leftW = 470;
  const head = fit(r.title, [52, 48, 44, 40], leftW, 3, 0.56);
  const headLines = head.lines
    .map((l, i) => `<tspan x="${M}" dy="${i === 0 ? 0 : Math.round(head.size * 1.08)}">${esc(l)}</tspan>`)
    .join('');
  const headY = 330;
  const left = `
  <text x="${M}" y="${M + 26}" font-size="24" font-weight="700" fill="${C.onField}">Spec Entropy</text>
  <text x="${M - 6}" y="${M + 26 + 150}" font-size="168" font-weight="900" fill="${C.vermilion}" letter-spacing="-6" style="font-variant-numeric:tabular-nums">${e.score}</text>
  <text x="${M + 8 + String(e.score).length * 96}" y="${M + 26 + 150}" font-size="28" font-weight="700" fill="${C.onField2}">/100 ${esc(e.label)}</text>
  <text x="${M}" y="${headY + head.size}" font-size="${head.size}" font-weight="800" fill="${C.onField}" letter-spacing="-1">${headLines}</text>`;

  // Right column: contact sheet + testimony rows.
  const rx = 600;
  const rw = W - M - rx;
  const gap = 10;
  const fw = Math.floor((rw - gap * (n - 1)) / n);
  const fh = Math.round(fw * 1.5);
  const frames = builds.map((b, i) => frame(b, rx + i * (fw + gap), M, fw, fh, `f${i}`)).join('');

  const rows = r.forks.filter((f) => f.diverged && !f.cosmetic && f.addressed >= 2).slice(0, 3);
  let y = M + fh + 64;
  const rowH = 30;
  const testimony = rows
    .map((f) => {
      const top = f.variants[0].builds.length > 1 ? f.variants[0] : null;
      const q = `<text x="${rx}" y="${y}" font-size="16" font-weight="400" fill="${C.onField2}">${esc(clip(f.question, 58))}</text>`;
      const cells = builds
        .map((b, i) => {
          const x = rx + i * (fw + gap);
          const v = f.variants.find((vv) => vv.builds.includes(b.label));
          if (!v) return `<rect x="${x + 0.5}" y="${y + 10.5}" width="${fw - 1}" height="${rowH - 1}" fill="none" stroke="${C.fieldRule}" stroke-dasharray="3 3"/>`;
          if (v === top) return `<rect x="${x}" y="${y + 10}" width="${fw}" height="${rowH}" fill="${C.onField}"/>`;
          return `<rect x="${x}" y="${y + 10}" width="${fw}" height="${rowH}" fill="${C.vermilion}"/>`;
        })
        .join('');
      const out = q + cells;
      y += rowH + 46;
      return out;
    })
    .join('');

  const legendY = Math.min(y - 6, H - M - 44);
  const legend = rows.length
    ? `<rect x="${rx}" y="${legendY - 13}" width="14" height="14" fill="${C.onField}"/><text x="${rx + 22}" y="${legendY}" font-size="16" fill="${C.onField2}">most common answer</text><rect x="${rx + 200}" y="${legendY - 13}" width="14" height="14" fill="${C.vermilion}"/><text x="${rx + 222}" y="${legendY}" font-size="16" fill="${C.onField2}">a different answer</text>`
    : '';

  const footer = `<text x="${M}" y="${H - M + 6}" font-size="20" fill="${C.onField2}"><tspan font-weight="700" fill="${C.onField}">rashomon</tspan>  Part of the PM tools family  github.com/yashkkapilesh/rashomon</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`Spec Entropy ${e.score} of 100, ${e.label}. ${r.title}`)}">
<title>${esc(`Spec Entropy ${e.score}/100: ${r.title}`)}</title>
<style>${fontFaces({ mono: false })}text{font-family:${SANS}}</style>
<rect width="${W}" height="${H}" fill="${C.field}"/>
${left}
${frames}
${testimony}
${legend}
${footer}
</svg>
`;
}
