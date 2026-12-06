import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildReport } from '../src/report.js';
import { renderHtml } from '../src/render/html.js';
import { a, b } from './helpers.js';

test('every linked scored fork has a detail target, including decisions the builds agreed on', () => {
  const report = buildReport([
    b('build-1', [a('loan.term', '36'), a('loan.amount.maximum', '10000')]),
    b('build-2', [a('loan.term', '36'), a('loan.amount.maximum', '20000')]),
  ]);
  assert.ok(report.forks.some(fork => !fork.diverged && fork.addressed >= 2));
  const html = renderHtml(report);
  const links = [...html.matchAll(/href="#(F\d+)"/g)].map(match => match[1]);
  assert.ok(links.length >= 2);
  for (const id of links) assert.ok(html.includes(`id="${id}"`), `${id} has no detail section`);
});

test('fork details preserve the full escaped decision instead of silently clipping it', () => {
  const choice = 'A contextual decision with its rationale. '.repeat(5) + '<approval remains manual>';
  const report = buildReport([
    b('build-1', [a('loan.approval.policy', 'manual', { choice })]),
    b('build-2', [a('loan.approval.policy', 'automatic')]),
  ]);
  const html = renderHtml(report);
  const escaped = choice.replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  assert.ok(html.includes(`<span class="c">${escaped}</span>`));
  assert.ok(!html.includes('<approval remains manual>'));
});
