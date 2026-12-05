import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normKey, keyTokens, normValue, jaccard, isCosmetic, tokens } from '../src/normalize.js';
import { clusterForks, splitEntropy } from '../src/cluster.js';
import { specEntropy, band, isDecisionPoint } from '../src/score.js';
import { buildPatch, decisionsBlock, stem } from '../src/patch.js';
import { buildReport, finding } from '../src/report.js';
import { classifyResult, classifyFirstScreen } from '../src/probes.js';
import { a, b } from './helpers.js';

test('tokens split camelCase and punctuation', () => assert.deepEqual(tokens('maxLoan_amount.v2'), ['max', 'loan', 'amount', 'v2']));
test('normKey is order-insensitive', () => assert.equal(normKey('loan.amount.max'), normKey('max.amount.loan')));
test('normKey folds synonyms: cap and maximum', () => assert.equal(normKey('amount.cap'), normKey('amount.maximum')));
test('normKey folds camelCase', () => assert.equal(normKey('maxLoanAmount'), normKey('loan.amount.max')));
test('normKey stems plurals', () => assert.equal(normKey('loan.terms'), normKey('loan.term')));
test('normKey drops stop words', () => assert.deepEqual(keyTokens('what is the amount'), ['amount']));
test('normKey of empty is unnamed', () => assert.equal(normKey(''), 'unnamed'));
test('normValue matches currency formats', () => assert.equal(normValue('$50,000'), normValue('50000')));
test('normValue expands k', () => assert.equal(normValue('50k'), '50000'));
test('normValue folds booleans', () => {
  assert.equal(normValue(true), 'yes');
  assert.equal(normValue('Enabled'), 'yes');
  assert.equal(normValue('off'), 'no');
});
test('normValue trims punctuation and case', () => assert.equal(normValue(' Inline. '), 'inline'));
test('normValue of empty is unspecified', () => assert.equal(normValue(''), 'unspecified'));
test('jaccard basics', () => {
  assert.equal(jaccard(['a', 'b'], ['a', 'b']), 1);
  assert.equal(jaccard(['a'], ['b']), 0);
  assert.equal(jaccard([], []), 1);
});
test('cosmetic by category', () => assert.equal(isCosmetic('cosmetic', ['amount']), true));
test('explicit behaviour category beats styling words', () => assert.equal(isCosmetic('behavior', ['color']), false));
test('cosmetic by key word when no category', () => assert.equal(isCosmetic('', ['color', 'primary']), true));

test('cluster merges differently worded keys', () => {
  const f = clusterForks([b('b1', [a('loan.amount.max', '50000')]), b('b2', [a('maxLoanAmount', '35000')]), b('b3', [a('amount.cap', '$50,000')])]);
  assert.equal(f.length, 1);
  assert.equal(f[0].addressed, 3);
  assert.equal(f[0].variants.length, 2);
  assert.deepEqual(f[0].variants[0].builds, ['A', 'C']);
});
test('cluster marks agreement as not diverged', () => {
  const f = clusterForks([b('b1', [a('age.min', '18')]), b('b2', [a('minimumAge', '18')])]);
  assert.equal(f[0].diverged, false);
  assert.equal(f[0].split, 0);
});
test('cluster records silent builds', () => {
  const f = clusterForks([b('b1', [a('x.rule', '1')]), b('b2', [a('x.rule', '2')]), b('b3', [])]);
  assert.deepEqual(f[0].silent, ['C']);
});
test('cluster never puts two assumptions from one build in a fork', () => {
  const f = clusterForks([b('b1', [a('amount.max', '1'), a('amount.cap', '2')]), b('b2', [a('amount.max', '1')])]);
  assert.ok(f.every((x) => x.variants.reduce((n, v) => n + v.builds.length, 0) === x.addressed));
  assert.equal(f.length, 2);
});
test('cluster uses judge aliases', () => {
  const builds = [b('b1', [a('co.applicant', 'no')]), b('b2', [a('joint.loan', 'yes')])];
  assert.equal(clusterForks(builds).length, 2);
  const f = clusterForks(builds, { aliases: { 'applicant.co': 'joint', 'joint': 'joint' } });
  assert.equal(f.length, 1);
  assert.equal(f[0].diverged, true);
});
test('cluster takes highest severity', () => {
  const f = clusterForks([b('b1', [a('k', '1', { severity: 'low' })]), b('b2', [a('k', '2', { severity: 'high' })])]);
  assert.equal(f[0].severity, 'high');
  assert.equal(f[0].weight, 3);
});
test('cluster tallies PRD lines', () => {
  const f = clusterForks([b('b1', [a('k', '1', { prdLine: 9 })]), b('b2', [a('k', '1', { prdLine: 9 })]), b('b3', [a('k', '1', { prdLine: 4 })])]);
  assert.deepEqual(f[0].prdLines[0], { line: 9, count: 2 });
});
test('probe outcomes become forks', () => {
  const f = clusterForks([b('b1', [], { 'empty-submit': 'inline-errors' }), b('b2', [], { 'empty-submit': 'alert-dialog' })]);
  assert.equal(f[0].key, 'probe.empty-submit');
  assert.equal(f[0].source, 'probe');
  assert.equal(f[0].diverged, true);
  assert.match(f[0].variants[0].label, /Blocked/);
});
test('ranking puts diverged high-severity first and assigns ids', () => {
  const f = clusterForks([b('b1', [a('low.one', '1', { severity: 'low' }), a('high.one', '1')]), b('b2', [a('low.one', '2', { severity: 'low' }), a('high.one', '2')])]);
  assert.equal(f[0].key, 'high.one');
  assert.equal(f[0].id, 'F1');
});
test('clustering is deterministic', () => {
  const mk = () => [b('b1', [a('a.b', '1'), a('c.d', 'x')]), b('b2', [a('b.a', '2'), a('d.c', 'x')])];
  assert.deepEqual(clusterForks(mk()), clusterForks(mk()));
});
test('splitEntropy', () => {
  assert.equal(splitEntropy([5]), 0);
  assert.equal(splitEntropy([1, 1]), 1);
  assert.ok(splitEntropy([4, 1]) < splitEntropy([3, 2]));
});

test('entropy is the weighted share of diverged decision points', () => {
  const f = clusterForks([b('b1', [a('h', '1'), a('l', '1', { severity: 'low' })]), b('b2', [a('h', '2'), a('l', '1', { severity: 'low' })])]);
  const e = specEntropy(f);
  assert.equal(e.points, 2);
  assert.equal(e.score, 75);
});
test('entropy ignores cosmetic forks', () => {
  const f = clusterForks([b('b1', [a('brand.color', 'red', { category: 'cosmetic' })]), b('b2', [a('brand.color', 'blue', { category: 'cosmetic' })])]);
  const e = specEntropy(f);
  assert.equal(e.score, 0);
  assert.equal(e.defaults, 1);
});
test('entropy ignores decisions only one build made', () => {
  const f = clusterForks([b('b1', [a('solo', '1')]), b('b2', [])]);
  assert.equal(isDecisionPoint(f[0]), false);
  assert.equal(specEntropy(f).solo, 1);
});
test('entropy of nothing is zero with a helpful verdict', () => {
  const e = specEntropy([]);
  assert.equal(e.score, 0);
  assert.match(e.verdict, /Not enough/);
});
test('low entropy is labelled consistent, never correct', () => {
  assert.equal(band(5).label, 'consistent');
  assert.match(band(5).verdict, /not correct/);
  assert.equal(band(30).label, 'drifting');
  assert.equal(band(60).label, 'divergent');
  assert.equal(band(90).label, 'fractured');
});
test('severity counts', () => {
  const f = clusterForks([b('b1', [a('h', '1')]), b('b2', [a('h', '2')])]);
  assert.equal(specEntropy(f).bySeverity.high, 1);
});

test('patch pins diverged forks with the majority', () => {
  const f = clusterForks([b('b1', [a('k', '1')]), b('b2', [a('k', '1')]), b('b3', [a('k', '2')])]);
  const p = buildPatch(f);
  assert.equal(p.length, 1);
  assert.equal(p[0].majority, true);
  assert.match(p[0].pin, /1\.$/);
});
test('patch offers choices when no two builds agree', () => {
  const f = clusterForks([b('b1', [a('k', '1')]), b('b2', [a('k', '2')])]);
  assert.match(buildPatch(f)[0].pin, /\[decide: 1 \/ 2\]/);
});
test('patch hides PRD text unless asked', () => {
  const f = clusterForks([b('b1', [a('k', '1')]), b('b2', [a('k', '2')])]);
  assert.equal(buildPatch(f)[0].quote, '');
  assert.equal(buildPatch(f, { includeSpec: true, lines: ['', '', 'Line three'] })[0].quote, 'Line three');
});
test('decisions block', () => {
  assert.equal(decisionsBlock([]), '');
  assert.match(decisionsBlock([{ fork: 'F1', line: 3, quote: '', question: 'Q?', options: [], pin: 'Q? x.', majority: true }]), /## Decisions\n\n- Q\? x\. \(pins line 3\)/);
});
test('stem turns a question into a label', () => assert.equal(stem('What is the largest loan?'), 'Largest loan'));

test('report title states the finding', () => {
  assert.equal(finding({ points: 10, diverged: 7 }, 5), 'Five builds split on 7 of 10 decisions');
  assert.match(finding({ points: 3, diverged: 0 }, 3), /same 3 calls/);
});
test('report drops failed builds and strips quotes by default', () => {
  const r = buildReport([b('build-1', [a('k', '1')]), b('build-2', [a('k', '2')]), { ...b('build-3', [a('k', '3')]), ok: false }], { specText: 'a\nb\nc' });
  assert.equal(r.forks[0].addressed, 2);
  assert.equal(r.forks[0].prdQuote, '');
  assert.equal(r.builds.length, 3);
  assert.equal(r.spec.text.length, 0);
});
test('report keeps quotes with includeSpec', () => {
  const r = buildReport([b('build-1', [a('k', '1')]), b('build-2', [a('k', '2')])], { specText: 'a\nb\nc', includeSpec: true });
  assert.equal(r.forks[0].prdQuote, 'Users choose an amount.');
});

test('classifyResult', () => {
  assert.equal(classifyResult("You're approved"), 'decision-approved');
  assert.equal(classifyResult('Application declined'), 'decision-declined');
  assert.equal(classifyResult('Application received. Thank you'), 'decision-pending');
  assert.equal(classifyResult('hello'), 'no-change');
});
test('classifyFirstScreen', () => {
  assert.equal(classifyFirstScreen(9), 'single-form');
  assert.equal(classifyFirstScreen(3), 'short-step');
  assert.equal(classifyFirstScreen(0), 'intro-screen');
});
test('cluster ignores namespace words in keys', () => {
  const f = clusterForks([b('b1', [a('pricing.apr', '9.9')]), b('b2', [a('cost.apr', '8.99')]), b('b3', [a('loan.apr.table', '8.99')])]);
  assert.equal(f.length, 1);
  assert.equal(f[0].addressed, 3);
});
test('cluster joins keys that share a PRD line and question', () => {
  const f = clusterForks([b('b1', [a('apr.shown', 'range', { prdLine: 32, question: 'What APR range is shown?' })]), b('b2', [a('rate.display', 'fixed', { prdLine: 32, question: 'What APR range is shown to users?' })])]);
  assert.equal(f.length, 1);
});
