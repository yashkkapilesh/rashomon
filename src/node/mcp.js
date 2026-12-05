// rashomon MCP server: zero-dependency, stdio, newline-delimited JSON-RPC 2.0.
// Paths are confined to the server's working directory.
import { createInterface } from 'node:readline';
import { join, relative } from 'node:path';
import { existsSync } from 'node:fs';
import { confined } from './files.js';
import { createRun } from './runs.js';
import { detectAgents } from './providers.js';
import { runBuilds } from './builder.js';
import { reportRun } from './run.js';
import { readText } from './files.js';
import { isDecisionPoint } from '../score.js';
import { VERSION } from '../version.js';

export const SUPPORTED_PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const MAX_LINE = 1024 * 1024;

export const TOOLS = [
  {
    name: 'rashomon_run',
    description: 'Start a rashomon run for a PRD. Creates .rashomon/runs/<id>/ with PROMPT.md and empty build-1..N folders. If provider keys are set in the server environment and build=true, it also builds with those models (sends the PRD to them). Otherwise, have N independent subagents each read PROMPT.md and write index.html + assumptions.json into one build-k folder, then call rashomon_report.',
    inputSchema: { type: 'object', properties: { prd: { type: 'string', description: 'PRD file, relative to the working directory.' }, n: { type: 'integer', minimum: 2, maximum: 12, default: 5 }, build: { type: 'boolean', default: false, description: 'Use provider keys to build now.' } }, required: ['prd'] },
  },
  {
    name: 'rashomon_forks',
    description: 'Spec Entropy and the ranked decision forks for a run folder: the question, the variants, which builds took which path, and the PRD line responsible. Read-only; does not write files.',
    inputSchema: { type: 'object', properties: { run_dir: { type: 'string' }, limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 } }, required: ['run_dir'] },
  },
  {
    name: 'rashomon_report',
    description: 'Render report.html, card.svg, forks.json, report.md, badge.md and patch.md for a run folder (probes builds with Playwright when installed). Returns the paths and the suggested PRD patch.',
    inputSchema: { type: 'object', properties: { run_dir: { type: 'string' }, include_spec: { type: 'boolean', default: false } }, required: ['run_dir'] },
  },
];

/** @param {string} text @param {any} [structured] */
const ok = (text, structured) => ({ content: [{ type: 'text', text }], ...(structured ? { structuredContent: structured } : {}) });
/** @param {string} text */
const bad = (text) => ({ content: [{ type: 'text', text }], isError: true });

/**
 * @param {string} name
 * @param {any} args
 * @param {{cwd?: string, env?: Record<string,string|undefined>, transport?: import('./providers.js').Transport}} [o]
 */
export async function callTool(name, args, o = {}) {
  const cwd = o.cwd ?? process.cwd();
  const env = o.env ?? process.env;
  try {
    switch (name) {
      case 'rashomon_run': {
        const prd = confined(cwd, String(args?.prd ?? ''));
        if (!existsSync(prd)) return bad(`No PRD at ${args?.prd}`);
        const n = Math.min(12, Math.max(2, Number(args?.n) || 5));
        const agents = detectAgents(env);
        const useKeys = !!args?.build && agents.length > 0;
        const run = createRun({ prd, n, root: join(cwd, '.rashomon', 'runs'), provenance: useKeys ? `${n} builds through rashomon_run across ${agents.map((a) => a.provider).join(', ')}.` : `${n} independent agent builds driven by the MCP client (one model family unless the client says otherwise).` });
        const rel = relative(cwd, run.dir);
        if (useKeys) {
          const res = await runBuilds({ spec: readText(prd), runDir: run.dir, n, agents, env, maxTokens: 16000, cacheDir: join(cwd, '.rashomon', 'cache'), transport: o.transport });
          return ok(`Built ${res.filter((r) => r.ok).length}/${n} in ${rel}. Next: rashomon_report with run_dir "${rel}".`, { run_dir: rel, builds: res });
        }
        return ok(`Run folder ready: ${rel}\nGive each of ${n} independent subagents the text of ${rel}/PROMPT.md and one folder ${rel}/build-k (k = 1..${n}). Each writes index.html and assumptions.json there without seeing the others. Then call rashomon_report with run_dir "${rel}".`, { run_dir: rel, prompt: `${rel}/PROMPT.md`, builds: Array.from({ length: n }, (_, i) => `${rel}/build-${i + 1}`) });
      }
      case 'rashomon_forks': {
        const dir = confined(cwd, String(args?.run_dir ?? ''));
        const res = await reportRun(dir, { probe: 'off', png: false, write: false });
        const r = res.report;
        const limit = Math.min(100, Math.max(1, Number(args?.limit) || 20));
        const forks = r.forks.filter(isDecisionPoint).slice(0, limit);
        const text = [`Spec Entropy ${r.entropy.score}/100 (${r.entropy.label}). ${r.title}.`, ...forks.map((f) => `${f.id} [${f.severity}] ${f.question} -> ${f.diverged ? f.variants.map((v) => `${v.label} (${v.builds.join('')})`).join(' | ') : 'agreed'}${f.prdLines[0] ? ` (PRD line ${f.prdLines[0].line})` : ''}`)].join('\n');
        return ok(text, { entropy: r.entropy, forks });
      }
      case 'rashomon_report': {
        const dir = confined(cwd, String(args?.run_dir ?? ''));
        const res = await reportRun(dir, { includeSpec: !!args?.include_spec });
        const files = Object.fromEntries(Object.entries(res.files).filter(([, v]) => v).map(([k, v]) => [k, relative(cwd, v)]));
        return ok(`Spec Entropy ${res.report.entropy.score}/100 (${res.report.entropy.label}). ${res.report.title}.\nWrote ${Object.values(files).join(', ')}.\n\n${readText(res.files.patch)}`, { entropy: res.report.entropy, files });
      }
      default:
        return bad(`Unknown tool: ${name}`);
    }
  } catch (e) {
    return bad(`Error: ${/** @type {Error} */ (e).message}`);
  }
}

/**
 * Handle one JSON-RPC message. Returns a response, or null for notifications.
 * @param {any} msg
 * @param {{cwd?: string, env?: Record<string,string|undefined>, transport?: import('./providers.js').Transport}} [o]
 */
export async function handleMessage(msg, o = {}) {
  const isReq = msg && typeof msg === 'object' && msg.jsonrpc === '2.0' && typeof msg.method === 'string';
  if (!isReq) return { jsonrpc: '2.0', id: msg?.id ?? null, error: { code: -32600, message: 'Invalid Request' } };
  const notification = !('id' in msg);
  const reply = (/** @type {any} */ result) => (notification ? null : { jsonrpc: '2.0', id: msg.id, result });
  const fail = (/** @type {number} */ code, /** @type {string} */ message) => (notification ? null : { jsonrpc: '2.0', id: msg.id, error: { code, message } });
  switch (msg.method) {
    case 'initialize': {
      const asked = msg.params?.protocolVersion;
      return reply({
        protocolVersion: SUPPORTED_PROTOCOLS.includes(asked) ? asked : SUPPORTED_PROTOCOLS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'rashomon', version: VERSION },
        instructions: 'rashomon measures how much a PRD leaves open. Call rashomon_run to make a run folder, have independent subagents fill build-1..N from PROMPT.md, then rashomon_report. rashomon_forks reads results without writing. No network unless build=true with provider keys.',
      });
    }
    case 'notifications/initialized':
    case 'notifications/cancelled':
      return null;
    case 'ping':
      return reply({});
    case 'tools/list':
      return reply({ tools: TOOLS });
    case 'tools/call': {
      const name = msg.params?.name;
      if (typeof name !== 'string' || !TOOLS.some((t) => t.name === name)) return fail(-32602, `Unknown tool: ${name}`);
      return reply(await callTool(name, msg.params?.arguments ?? {}, o));
    }
    default:
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}

/**
 * Run the stdio server until stdin closes.
 * @param {{input?: NodeJS.ReadableStream, output?: NodeJS.WritableStream, cwd?: string, env?: Record<string,string|undefined>}} [o]
 */
export function startMcp(o = {}) {
  const input = o.input ?? process.stdin;
  const output = o.output ?? process.stdout;
  const rl = createInterface({ input, crlfDelay: Infinity });
  let chain = Promise.resolve();
  rl.on('line', (line) => {
    if (!line.trim()) return;
    chain = chain.then(async () => {
      if (line.length > MAX_LINE) return void output.write(`${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Message too large' } })}\n`);
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        return void output.write(`${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })}\n`);
      }
      const res = await handleMessage(msg, { cwd: o.cwd, env: o.env });
      if (res) output.write(`${JSON.stringify(res)}\n`);
    });
  });
  return new Promise((done) => rl.on('close', () => chain.then(() => done(undefined))));
}
