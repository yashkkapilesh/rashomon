import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Cache, cacheKey } from '../src/node/cache.js';
import { detectAgents, assignSlots, requestFor, parseResponse, complete } from '../src/node/providers.js';
import { runBuilds } from '../src/node/builder.js';
import { reportRun } from '../src/node/run.js';
import { safePath, serve } from '../src/node/serve.js';
import { confined, specHash, numbered, loadBuilds } from '../src/node/files.js';
import { parseJudge, judgePrompt } from '../src/node/judge.js';
import { createRun } from '../src/node/runs.js';
import { main } from '../src/node/cli.js';
import { handleMessage } from '../src/node/mcp.js';

const tmp = () => mkdtempSync(join(tmpdir(), 'rashomon-test-'));
const REPLY = (v) => `Sure.\n\`\`\`html\n<!doctype html><html><body>${v}</body></html>\n\`\`\`\n\`\`\`json\n${JSON.stringify({ assumptions: [{ key: 'loan.amount.max', question: 'Max?', choice: v, value: v, prd_line: 1, category: 'validation', severity: 'high' }] })}\n\`\`\``;

/** Fake transport: counts calls, answers like the provider would. */
function fake(answers) {
  const calls = [];
  const t = async (url, init) => {
    calls.push({ url, init });
    const v = answers[(calls.length - 1) % answers.length];
    const text = REPLY(v);
    const body = url.includes('anthropic') ? { content: [{ type: 'text', text }], usage: { output_tokens: 10 } } : url.includes('googleapis') ? { candidates: [{ content: { parts: [{ text }] } }] } : { choices: [{ message: { content: text } }] };
    return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
  };
  return { t, calls };
}

test('cache round-trip and key validation', () => {
  const c = new Cache(tmp());
  const k = cacheKey({ specHash: 'a', provider: 'p', model: 'm', slot: 0, maxTokens: 1 });
  assert.equal(c.get(k), null);
  c.set(k, { html: 'h', json: 'j', agent: 'x' });
  assert.equal(c.get(k).html, 'h');
  assert.throws(() => c.file('../evil'));
});
test('cache key changes with spec and slot', () => {
  const base = { specHash: 'a', provider: 'p', model: 'm', slot: 0, maxTokens: 1 };
  assert.notEqual(cacheKey(base), cacheKey({ ...base, specHash: 'b' }));
  assert.notEqual(cacheKey(base), cacheKey({ ...base, slot: 1 }));
});
test('spec hash ignores trailing whitespace and CRLF', () => assert.equal(specHash('a  \r\nb\n'), specHash('a\nb')));
test('numbered adds line numbers', () => assert.equal(numbered('x\ny'), '1 | x\n2 | y'));
test('providers used only when their key is set', () => {
  assert.equal(detectAgents({}).length, 0);
  assert.deepEqual(detectAgents({ ANTHROPIC_API_KEY: 'k', GEMINI_API_KEY: 'g' }).map((a) => a.provider), ['anthropic', 'gemini']);
  assert.equal(detectAgents({ OPENROUTER_API_KEY: 'k' }).length, 3);
  assert.equal(detectAgents({ OPENAI_API_KEY: 'k', RASHOMON_OPENAI_MODEL: 'custom' })[0].model, 'custom');
});
test('slots round-robin across agents', () => {
  const s = assignSlots([{ provider: 'a', model: 'x', family: 'x' }, { provider: 'b', model: 'y', family: 'y' }], 5);
  assert.deepEqual(s.map((x) => x.provider), ['a', 'b', 'a', 'b', 'a']);
  assert.deepEqual(s.map((x) => x.slot), [0, 0, 1, 1, 2]);
});
test('requests carry the token cap and the right auth header', () => {
  const env = { ANTHROPIC_API_KEY: 'ak', OPENAI_API_KEY: 'ok', GEMINI_API_KEY: 'gk', OPENROUTER_API_KEY: 'rk' };
  const an = requestFor({ provider: 'anthropic', model: 'm', family: 'f' }, 'p', { env, maxTokens: 123 });
  assert.equal(an.body.max_tokens, 123);
  assert.equal(an.headers['x-api-key'], 'ak');
  assert.equal(requestFor({ provider: 'openai', model: 'm', family: 'f' }, 'p', { env, maxTokens: 5 }).body.max_completion_tokens, 5);
  assert.equal(requestFor({ provider: 'gemini', model: 'm', family: 'f' }, 'p', { env, maxTokens: 5 }).body.generationConfig.maxOutputTokens, 5);
  assert.match(requestFor({ provider: 'openrouter', model: 'm', family: 'f' }, 'p', { env, maxTokens: 5 }).headers.authorization, /Bearer rk/);
});
test('non-HTTPS OpenAI base URL is refused', () => {
  assert.throws(() => requestFor({ provider: 'openai', model: 'm', family: 'f' }, 'p', { env: { OPENAI_API_KEY: 'k', OPENAI_BASE_URL: 'http://evil' }, maxTokens: 5 }), /non-HTTPS/);
});
test('parseResponse per provider', () => {
  assert.equal(parseResponse('anthropic', { content: [{ type: 'text', text: 'a' }] }).text, 'a');
  assert.equal(parseResponse('gemini', { candidates: [{ content: { parts: [{ text: 'g' }] } }] }).text, 'g');
  assert.equal(parseResponse('openai', { choices: [{ message: { content: 'o' } }] }).text, 'o');
});
test('HTTP errors never echo the key', async () => {
  const t = async () => ({ ok: false, status: 401, json: async () => ({}), text: async () => 'bad key sk-abcdefghijklmnop' });
  await assert.rejects(complete({ provider: 'openai', model: 'm', family: 'f' }, 'p', { env: { OPENAI_API_KEY: 'sk-abcdefghijklmnop' }, maxTokens: 5, transport: t }), (e) => !e.message.includes('abcdefghijklmnop'));
});
test('runBuilds writes isolated build folders and caches by spec hash', async () => {
  const dir = tmp();
  const { t, calls } = fake(['50000', '35000', '25000']);
  const agents = detectAgents({ ANTHROPIC_API_KEY: 'k', OPENAI_API_KEY: 'k', GEMINI_API_KEY: 'k' });
  const o = { spec: 'Users enter an amount.', runDir: join(dir, 'run'), n: 3, agents, env: { ANTHROPIC_API_KEY: 'k', OPENAI_API_KEY: 'k', GEMINI_API_KEY: 'k' }, maxTokens: 1000, cacheDir: join(dir, 'cache'), transport: t };
  const r = await runBuilds(o);
  assert.equal(r.filter((x) => x.ok).length, 3);
  assert.equal(calls.length, 3);
  assert.ok(existsSync(join(dir, 'run', 'build-2', 'assumptions.json')));
  const again = await runBuilds({ ...o, runDir: join(dir, 'run2') });
  assert.equal(calls.length, 3, 'second run served from cache');
  assert.ok(again.every((x) => x.cached));
});
test('runBuilds reports a reply that breaks the contract', async () => {
  const dir = tmp();
  const t = async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'no blocks' } }] }), text: async () => '' });
  const r = await runBuilds({ spec: 's', runDir: join(dir, 'run'), n: 2, agents: detectAgents({ OPENAI_API_KEY: 'k' }), env: { OPENAI_API_KEY: 'k' }, maxTokens: 1000, cacheDir: join(dir, 'c'), transport: t });
  assert.ok(r.every((x) => !x.ok && /html/.test(x.error)));
  assert.ok(!existsSync(join(dir, 'run', 'build-1')));
});
test('loadBuilds flags missing files', () => {
  const dir = tmp();
  mkdirSync(join(dir, 'build-1'));
  const [x] = loadBuilds(dir);
  assert.equal(x.ok, false);
  assert.ok(x.errors.some((e) => /index.html/.test(e)));
});
test('reportRun writes every output and keeps spec text out by default', async () => {
  const dir = tmp();
  writeFileSync(join(dir, 'spec.md'), 'SECRET-SPEC-SENTENCE about amounts\nline 2');
  for (const [k, v] of [[1, '50000'], [2, '35000']]) {
    mkdirSync(join(dir, `build-${k}`));
    writeFileSync(join(dir, `build-${k}`, 'index.html'), '<!doctype html><html></html>');
    writeFileSync(join(dir, `build-${k}`, 'assumptions.json'), JSON.stringify({ assumptions: [{ key: 'amount.max', question: 'Max?', choice: v, prd_line: 1, prd_quote: 'SECRET-SPEC-SENTENCE about amounts', severity: 'high' }] }));
  }
  const res = await reportRun(dir, { probe: 'off', png: false });
  assert.equal(res.report.entropy.score, 100);
  for (const f of ['report.html', 'card.svg', 'forks.json', 'report.md', 'badge.md', 'patch.md']) assert.ok(existsSync(join(dir, f)), f);
  for (const f of ['report.html', 'card.svg', 'forks.json', 'report.md', 'badge.md']) assert.ok(!readFileSync(join(dir, f), 'utf8').includes('SECRET-SPEC'), `${f} leaks spec text`);
  assert.ok(readFileSync(join(dir, 'patch.md'), 'utf8').includes('SECRET-SPEC'), 'patch.md is local and quotes the PRD');
  const withSpec = await reportRun(dir, { probe: 'off', png: false, includeSpec: true });
  assert.ok(readFileSync(join(dir, 'report.html'), 'utf8').includes('SECRET-SPEC'));
  assert.equal(withSpec.report.includeSpec, true);
});
test('confined refuses escapes', () => {
  assert.throws(() => confined('/a/b', '../c'));
  assert.equal(confined('/a/b', 'c/d'), '/a/b/c/d');
});
test('safePath blocks traversal, including encoded forms', () => {
  const root = '/srv/run';
  assert.equal(safePath(root, '/../etc/passwd'), null);
  assert.equal(safePath(root, '/..%2f..%2fetc%2fpasswd.html'), null);
  assert.equal(safePath(root, '/%2e%2e/secret.html'), null);
  assert.equal(safePath(root, '/build-1/..%5c..%5cx.html'), null);
  assert.equal(safePath(root, '/.git/config.json'), null);
  assert.equal(safePath(root, '/%zz'), null);
  assert.equal(safePath(root, '/spec.txt'), null);
  assert.equal(safePath(root, '/'), '/srv/run/report.html');
  assert.equal(safePath(root, '/build-2/index.html'), '/srv/run/build-2/index.html');
});
test('serve answers 404 for traversal and sandboxes builds', async () => {
  const dir = tmp();
  mkdirSync(join(dir, 'build-1'));
  writeFileSync(join(dir, 'build-1', 'index.html'), '<html></html>');
  writeFileSync(join(dir, 'report.html'), '<html>r</html>');
  const s = await serve(dir);
  try {
    assert.equal((await fetch(`${s.url}..%2f..%2fetc%2fpasswd`)).status, 404);
    const r = await fetch(`${s.url}build-1/index.html`);
    assert.match(r.headers.get('content-security-policy'), /sandbox/);
    assert.match(r.headers.get('content-security-policy'), /connect-src 'none'/);
    assert.equal((await fetch(s.url)).status, 200);
  } finally {
    await s.close();
  }
});
test('judge reply parsing ignores unknown keys', () => {
  const items = [{ key: 'a', question: 'A?' }, { key: 'b', question: 'B?' }];
  assert.deepEqual(parseJudge('ok {"groups":[["b","a","zzz"]]}', items), { a: 'a', b: 'a' });
  assert.deepEqual(parseJudge('garbage', items), {});
  assert.match(judgePrompt(items), /a: A\?/);
});
test('createRun lays out the run folder', () => {
  const dir = tmp();
  writeFileSync(join(dir, 'prd.md'), 'hello');
  const r = createRun({ prd: join(dir, 'prd.md'), n: 3, root: join(dir, 'runs'), provenance: 'test', id: 'r1' });
  assert.deepEqual(readdirSync(r.dir).sort(), ['PROMPT.md', 'build-1', 'build-2', 'build-3', 'run.json', 'spec.md']);
  assert.match(readFileSync(join(r.dir, 'PROMPT.md'), 'utf8'), /1 \| hello/);
  assert.throws(() => createRun({ prd: join(dir, 'prd.md'), n: 2, root: join(dir, 'runs'), provenance: 't', id: '../x' }));
});

/** @param {string[]} argv @param {object} [env] */
async function cli(argv, env = {}) {
  let out = '';
  let err = '';
  const code = await main(argv, { env, stdout: (s) => (out += s), stderr: (s) => (err += s) });
  return { code, out, err };
}
test('cli help and version', async () => {
  assert.match((await cli(['--help'])).out, /rashomon run/);
  assert.equal((await cli(['--version'])).out.trim(), '0.1.0');
});
test('cli run without keys explains the keyless paths', async () => {
  const dir = tmp();
  writeFileSync(join(dir, 'p.md'), 'x');
  const r = await cli(['run', join(dir, 'p.md')]);
  assert.equal(r.code, 2);
  assert.match(r.err, /rashomon init/);
});
test('cli dry-run prints the exact prompt and sends nothing', async () => {
  const dir = tmp();
  writeFileSync(join(dir, 'p.md'), 'The PRD body');
  const r = await cli(['run', join(dir, 'p.md'), '--dry-run', '--cheap'], { ANTHROPIC_API_KEY: 'k' });
  assert.match(r.out, /Would send this prompt to 3 build/);
  assert.match(r.out, /1 \| The PRD body/);
});
test('cli demo and fail-over gate', async () => {
  const dir = tmp();
  const ok = await cli(['demo', '--out', dir, '--no-color']);
  assert.equal(ok.code, 0);
  assert.match(ok.out, /Spec Entropy \d+ -> \d+/);
  assert.ok(existsSync(join(dir, 'loan-v1', 'report.html')));
  assert.equal((await cli(['demo', '--out', dir, '--fail-over', '10'])).code, 1);
});
test('cli rejects bad numbers', async () => assert.equal((await cli(['demo', '--fail-over', 'abc'])).code, 2));
test('mcp lists three tools and answers errors cleanly', async () => {
  const list = await handleMessage({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
  assert.deepEqual(list.result.tools.map((t) => t.name), ['rashomon_run', 'rashomon_forks', 'rashomon_report']);
  const bad = await handleMessage({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'rashomon_forks', arguments: { run_dir: '../../etc' } } });
  assert.equal(bad.result.isError, true);
  assert.equal(await handleMessage({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
  assert.equal((await handleMessage({ jsonrpc: '2.0', id: 3, method: 'nope' })).error.code, -32601);
});
test('mcp rashomon_run makes a run folder for subagents', async () => {
  const dir = tmp();
  writeFileSync(join(dir, 'p.md'), 'x');
  const r = await handleMessage({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'rashomon_run', arguments: { prd: 'p.md', n: 3 } } }, { cwd: dir, env: {} });
  assert.equal(r.result.structuredContent.builds.length, 3);
  assert.ok(existsSync(join(dir, r.result.structuredContent.prompt)));
});
