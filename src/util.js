// Small shared helpers. Browser-safe: no node: imports here.

/** Maximum size of one input file we accept (bytes). Inputs are untrusted. */
export const MAX_INPUT_BYTES = 2 * 1024 * 1024;
/** Maximum size of one build's index.html. */
export const MAX_BUILD_BYTES = 1024 * 1024;
/** Maximum assumptions read from one build. */
export const MAX_ASSUMPTIONS = 200;

/**
 * Escape text for HTML/SVG/XML output.
 * @param {unknown} s
 */
export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Make text safe for one Markdown line or table cell.
 * @param {unknown} s
 */
export function mdCell(s) {
  return String(s ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\|/g, '\\|')
    .replace(/<(?=[a-zA-Z!/?])/g, '&lt;')
    .trim();
}

/**
 * Truncate to n characters with an ellipsis.
 * @param {unknown} s
 * @param {number} n
 */
export function clip(s, n) {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : `${t.slice(0, Math.max(1, n - 1)).trimEnd()}…`;
}

/**
 * Stable FNV-1a 32-bit hash as 8 hex chars (browser-safe; node code uses sha256).
 * @param {string} s
 */
export function fnv(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Builds are labelled A, B, C... like witnesses. @param {number} i zero-based */
export const witness = (i) => String.fromCharCode(65 + (i % 26));
