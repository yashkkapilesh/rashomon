import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildReport } from '../src/report.js';
import { renderHtml, renderCard, renderMarkdown, renderTerminal, renderJson, badgeUrl, CSP } from '../src/render/index.js';
import { wrap, fit, textWidth } from '../src/render/text.js';
import { a, b } from './helpers.js';

const XSS = '<script>alert(1)</script>';
const rep = (o = {}) => buildReport([b('build-1', [a('k', XSS, { question: `${XSS}?` }), a('brand.color', 'red', { category: 'cosmetic' })], { 'empty-submit': 'inline-errors' }), b('build-2', [a('k', 'two'), a('brand.color', 'blue', { category: 'cosmetic' })], { 'empty-submit': 'alert-dialog' })], o);

test('html escapes user text and sets a strict CSP', () => {
  const h = renderHtml(rep());
  assert.ok(!h.includes(XSS));
  assert.ok(h.includes('&lt;script&gt;'));
  assert.ok(h.includes(CSP));
  assert.ok(!/script-src/.test(CSP));
  assert.ok(!/<script/i.test(h));
});
test('html supports dark mode and the footer lockup', () => {
  const h = renderHtml(rep());
  assert.match(h, /prefers-color-scheme:dark/);
  assert.match(h, /data-theme=dark/);
  assert.match(h, /Part of the PM tools family/);
});
test('html separates left-to-defaults from scored forks', () => {
  const h = renderHtml(rep());
  assert.match(h, /Left to defaults/);
  assert.match(h, /What is the primary colour|Q brand.color/);
});
test('html refuses non-image screenshot URIs', () => {
  const r = rep();
  r.builds[0].shot = 'javascript:alert(1)';
  assert.ok(!renderHtml(r).includes('javascript:'));
});
test('card is a full-size 1200x630 svg with escaped text', () => {
  const s = renderCard(rep());
  assert.match(s, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="1200" height="630" viewBox="0 0 1200 630"/);
  assert.ok(!s.includes(XSS));
  assert.match(s, /github.com\/yashkkapilesh\/rashomon/);
});
test('card shows the score', () => assert.match(renderCard(rep()), />100<\/text>|>100</));
test('markdown has the table, patch and badge', () => {
  const m = renderMarkdown(rep());
  assert.match(m, /\| Fork \| Decision/);
  assert.match(m, /## Suggested PRD patch/);
  assert.match(m, /img.shields.io/);
  assert.ok(!m.replace(/```[\s\S]*?```/g, '').includes('<script>'));
});
test('terminal fits 80 columns and honours no color', () => {
  const t = renderTerminal(rep(), { color: false });
  assert.ok(t.split('\n').every((l) => l.length <= 80), t);
  assert.ok(!t.includes('\x1b['));
  assert.ok(renderTerminal(rep(), { color: true }).includes('\x1b['));
});
test('json omits screenshots and spec text', () => {
  const j = JSON.parse(renderJson(rep({ specText: 'SPECX' })));
  assert.equal(j.forks.length > 0, true);
  assert.ok(!JSON.stringify(j).includes('SPECX'));
  assert.equal(typeof j.builds[0].screenshot, 'boolean');
});
test('badge url encodes dashes and colour by band', () => {
  const r = rep();
  assert.match(badgeUrl(r), /spec%20entropy-100%2F100%20fractured-E8432A/);
  r.entropy.score = 5;
  r.entropy.label = 'consistent';
  assert.match(badgeUrl(r), /1F9D55$/);
});
test('wrap respects width and line limits with an ellipsis', () => {
  const w = wrap('one two three four five six seven eight nine ten eleven twelve', 40, 300, 2);
  assert.equal(w.lines.length, 2);
  assert.equal(w.overflow, true);
  assert.ok(w.lines[1].endsWith('…'));
  assert.ok(w.lines.every((l) => textWidth(l, 40) <= 300));
});
test('fit shrinks before it truncates', () => {
  const f = fit('Five builds split on 17 of 21 decisions', [52, 48, 44, 40], 470, 2);
  assert.ok(f.lines.length <= 2);
  assert.ok(!f.lines.join(' ').includes('…'));
});
