// Text fitting for SVG: no font metrics, so estimate width per character.

/**
 * Estimated width of a string in px for Schibsted Grotesk.
 * @param {string} s
 * @param {number} size
 * @param {number} [em] average advance in em (0.55 for weight 800, 0.5 for 400)
 */
export function textWidth(s, size, em = 0.55) {
  let w = 0;
  for (const ch of String(s)) w += /[mwMW@]/.test(ch) ? 0.85 : /[il.,:;'|! ]/.test(ch) ? 0.3 : /[A-Z0-9]/.test(ch) ? 0.64 : 1;
  return w * size * em * 1.0;
}

/**
 * Greedy wrap into at most maxLines lines of maxWidth px; ellipsis on overflow.
 * @param {string} s
 * @param {number} size
 * @param {number} maxWidth
 * @param {number} maxLines
 * @param {number} [em]
 * @returns {{lines: string[], overflow: boolean}}
 */
export function wrap(s, size, maxWidth, maxLines, em = 0.55) {
  const words = String(s ?? '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  /** @type {string[]} */ const lines = [];
  let cur = '';
  let i = 0;
  for (; i < words.length; i++) {
    const next = cur ? `${cur} ${words[i]}` : words[i];
    if (textWidth(next, size, em) <= maxWidth || !cur) {
      cur = next;
    } else {
      lines.push(cur);
      cur = words[i];
      if (lines.length === maxLines) break;
    }
  }
  let overflow = false;
  if (lines.length < maxLines && cur) lines.push(cur);
  else if (cur) overflow = true;
  if (overflow || lines.some((l) => textWidth(l, size, em) > maxWidth)) {
    overflow = true;
    const last = lines.length - 1;
    let l = lines[last];
    while (l.length > 1 && textWidth(`${l}…`, size, em) > maxWidth) l = l.slice(0, -1);
    lines[last] = `${l.trimEnd()}…`;
  }
  return { lines, overflow };
}

/**
 * Largest size from the list that fits without overflow.
 * @param {string} s
 * @param {number[]} sizes descending
 * @param {number} maxWidth
 * @param {number} maxLines
 * @param {number} [em]
 */
export function fit(s, sizes, maxWidth, maxLines, em = 0.55) {
  for (const size of sizes) {
    const r = wrap(s, size, maxWidth, maxLines, em);
    if (!r.overflow) return { size, lines: r.lines };
  }
  const size = sizes[sizes.length - 1];
  return { size, lines: wrap(s, size, maxWidth, maxLines, em).lines };
}
