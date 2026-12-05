import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAssumptions, validateAssumptions, validateHtml, extractBuild } from '../src/contract.js';

test('valid assumptions pass', () => {
  const r = parseAssumptions(JSON.stringify({ assumptions: [{ key: 'a.b', question: 'Q?', choice: 'x', value: 'x', prd_line: 2, category: 'data', severity: 'low' }] }), { prdLines: 10 });
  assert.equal(r.ok, true);
  assert.equal(r.assumptions[0].prdLine, 2);
});
test('bad JSON fails', () => assert.equal(parseAssumptions('{nope').ok, false));
test('non-object fails', () => assert.equal(validateAssumptions(42).ok, false));
test('missing array fails', () => assert.equal(validateAssumptions({}).ok, false));
test('bare array is accepted', () => assert.equal(validateAssumptions([{ key: 'k', choice: 'c' }]).ok, true));
test('key is required', () => assert.match(validateAssumptions({ assumptions: [{ choice: 'x' }] }).errors[0], /key/));
test('choice or value is required', () => assert.equal(validateAssumptions({ assumptions: [{ key: 'k' }] }).ok, false));
test('duplicate keys warn and keep the first', () => {
  const r = validateAssumptions({ assumptions: [{ key: 'k', choice: '1' }, { key: 'k', choice: '2' }] });
  assert.equal(r.assumptions.length, 1);
  assert.ok(r.warnings.some((w) => /duplicate/.test(w)));
});
test('line past end of PRD is dropped with a warning', () => {
  const r = validateAssumptions({ assumptions: [{ key: 'k', choice: '1', prd_line: 99 }] }, { prdLines: 10 });
  assert.equal(r.assumptions[0].prdLine, null);
  assert.ok(r.warnings.some((w) => /past the end/.test(w)));
});
test('unknown severity defaults to medium; unknown category to behavior', () => {
  const r = validateAssumptions({ assumptions: [{ key: 'k', choice: '1', severity: 'huge', category: 'vibes' }] });
  assert.equal(r.assumptions[0].severity, 'medium');
  assert.equal(r.assumptions[0].category, 'behavior');
});
test('cosmetic items without a line do not warn', () => {
  assert.equal(validateAssumptions({ assumptions: [{ key: 'brand.color', choice: 'red', category: 'cosmetic' }] }).warnings.length, 0);
});
test('long strings are clipped', () => {
  const r = validateAssumptions({ assumptions: [{ key: 'k', choice: 'x'.repeat(5000) }] });
  assert.ok(r.assumptions[0].choice.length <= 300);
});
test('html contract', () => {
  assert.equal(validateHtml('<!doctype html><html></html>').ok, true);
  assert.equal(validateHtml('').ok, false);
  assert.equal(validateHtml('just text').ok, false);
  assert.match(validateHtml('<html><script src="https://cdn.x/y.js"></script></html>').warnings[0], /external/);
  assert.match(validateHtml('<html><script>fetch("/x")</script></html>').warnings[0], /network/);
});
test('extractBuild finds both fenced blocks', () => {
  const r = extractBuild('Here:\n```html\n<html></html>\n```\nand\n```json\n{"assumptions":[]}\n```\n');
  assert.deepEqual(r, { html: '<html></html>', json: '{"assumptions":[]}' });
  assert.equal(extractBuild('```html\n<html>\n```'), null);
});
