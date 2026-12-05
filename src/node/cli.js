// rashomon command line.
import { resolve, join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { VERSION } from '../version.js';
import { renderTerminal, renderJson, renderMarkdown } from '../render/index.js';
import { detectAgents, PROVIDERS } from './providers.js';
import { buildPrompt, readText } from './files.js';
import { createRun } from './runs.js';
import { runBuilds } from './builder.js';
import { reportRun } from './run.js';
import { serve } from './serve.js';
import { INSTALL_HINT } from './playwright.js';

export const PKG_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DEMO_RUNS = [join(PKG_ROOT, 'examples', 'runs', 'loan-v1'), join(PKG_ROOT, 'examples', 'runs', 'loan-v2')];

export const HELP = `rashomon ${VERSION}: same PRD, N agents, N products. Here is what you forgot to decide.

Usage
  rashomon run <prd.md>          build the PRD with N agents (BYOK), then report
  rashomon init <prd.md>         make an empty run folder for agents you drive yourself
                                 (the Claude Code /rashomon skill uses this)
  rashomon report <run-dir>      re-render from saved build outputs
  rashomon demo                  keyless demo on the bundled loan-application runs
  rashomon serve <run-dir>       local viewer for the report and each live build
  rashomon mcp                   MCP server on stdio

Options
  -n, --n <N>          builds per run (default 5)
  --cheap              3 builds and a smaller token cap
  --max-tokens <T>     output token cap per build (default 16000; --cheap 8000)
  --no-cache           ignore cached builds for this spec hash
  --judge              let an LLM merge equivalent assumption keys (sends keys and questions only)
  --include-spec       quote PRD sentences in the HTML, Markdown and JSON (off by default)
  --prd <file>         PRD for report (default: spec.md in the run folder)
  --no-probe           skip Playwright screenshots and probes
  --reprobe            probe again even if probes.json exists
  --no-png             do not render card.png
  --out <dir>          where to write outputs (default: the run folder)
  --format <f>         terminal output: text (default), json, md
  --fail-over <N>      exit 1 if Spec Entropy is above N (CI gate)
  --dry-run            run: print exactly what would be sent, send nothing
  --agent <label>      init: who will build (default "Claude Code subagent")
  --port <P>           serve: port (default random)
  --no-color           plain output (NO_COLOR is respected)
  -h, --help, -v, --version

Keys (a provider is used only when its key is set; nothing is sent otherwise)
  ANTHROPIC_API_KEY  OPENAI_API_KEY (+ OPENAI_BASE_URL)  GEMINI_API_KEY or GOOGLE_API_KEY
  OPENROUTER_API_KEY    Override models with RASHOMON_<PROVIDER>_MODEL.
`;

/**
 * @param {string[]} argv
 */
export function parseArgs(argv) {
  /** @type {Record<string, string|boolean>} */ const f = {};
  /** @type {string[]} */ const pos = [];
  const takes = new Set(['n', 'max-tokens', 'prd', 'out', 'format', 'fail-over', 'agent', 'port']);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') f.help = true;
    else if (a === '-v') f.version = true;
    else if (a === '-n') f.n = argv[++i] ?? '';
    else if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split(/=(.*)/s);
      if (takes.has(k)) f[k] = v ?? argv[++i] ?? '';
      else f[k] = true;
    } else pos.push(a);
  }
  return { f, pos };
}

/**
 * @param {string|boolean|undefined} v
 * @param {number} dflt
 * @param {number} min
 * @param {number} max
 * @param {string} name
 */
function int(v, dflt, min, max, name) {
  if (v === undefined) return dflt;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`--${name} must be a whole number from ${min} to ${max}`);
  return n;
}

/**
 * @param {string[]} argv
 * @param {{env?: Record<string,string|undefined>, stdout?: (s: string) => void, stderr?: (s: string) => void, cwd?: string, transport?: import('./providers.js').Transport}} [io]
 * @returns {Promise<number>}
 */
export async function main(argv, io = {}) {
  const env = io.env ?? process.env;
  const out = io.stdout ?? ((s) => process.stdout.write(s));
  const err = io.stderr ?? ((s) => process.stderr.write(s));
  const { f, pos } = parseArgs(argv);
  const color = !f['no-color'] && !env.NO_COLOR && (io.stdout ? false : !!process.stdout.isTTY);
  const cmd = pos[0];
  if (f.version) return out(`${VERSION}\n`), 0;
  if (f.help || !cmd) return out(HELP), cmd || f.help ? 0 : 2;

  try {
    const failOver = f['fail-over'] === undefined ? null : int(f['fail-over'], 0, 0, 100, 'fail-over');
    const format = String(f.format || 'text');
    if (!['text', 'json', 'md'].includes(format)) throw new Error('--format must be text, json or md');
    const cheap = !!f.cheap;
    const n = int(f.n, cheap ? 3 : 5, 2, 12, 'n');
    const maxTokens = int(f['max-tokens'], cheap ? 8000 : 16000, 1000, 128000, 'max-tokens');
    const probe = f['no-probe'] ? 'off' : f.reprobe ? 'force' : 'auto';
    const log = (/** @type {string} */ s) => err(`${s}\n`);

    /**
     * @param {Awaited<ReturnType<typeof reportRun>>} res
     */
    const finish = (res) => {
      const r = res.report;
      if (format === 'json') out(renderJson(r));
      else if (format === 'md') out(renderMarkdown(r));
      else {
        out(renderTerminal(r, { color }));
        const rel = (/** @type {string} */ p) => relative(io.cwd ?? process.cwd(), p) || '.';
        out(`\nWrote ${rel(res.files.html)}, card.svg${res.files.png ? ', card.png' : ''}, forks.json, report.md, badge.md, patch.md\n`);
        if (!res.playwright && probe !== 'off') err(`\n${INSTALL_HINT}\n`);
      }
      if (failOver !== null && r.entropy.score > failOver) {
        err(`Spec Entropy ${r.entropy.score} is above --fail-over ${failOver}.\n`);
        return 1;
      }
      return 0;
    };

    /** @type {any} */
    let judge = null;
    if (f.judge) {
      judge = detectAgents(env)[0] || null;
      if (!judge) throw new Error('--judge needs a provider key (see --help)');
    }

    switch (cmd) {
      case 'run': {
        const prd = pos[1];
        if (!prd || !existsSync(prd)) throw new Error('run needs a PRD file: rashomon run prd.md');
        const spec = readText(prd);
        const agents = detectAgents(env);
        if (f['dry-run']) {
          out(`Would send this prompt to ${n} build(s) across: ${agents.length ? agents.map((a) => `${a.provider}:${a.model}`).join(', ') : 'no provider (no keys set)'}\nToken cap per build: ${maxTokens}\n\n${buildPrompt(spec)}`);
          return 0;
        }
        if (!agents.length) {
          err(`No provider key is set, so rashomon cannot build anything by itself.\n  Set one of: ${['ANTHROPIC_API_KEY', 'OPENAI_API_KEY', 'GEMINI_API_KEY', 'OPENROUTER_API_KEY'].join(', ')}\n  Or keyless inside Claude Code: run /rashomon ${prd} (subagents do the builds),\n  or "rashomon init ${prd}", have any agents fill build-k/, then "rashomon report <run-dir>".\n  To see a finished example: rashomon demo\n`);
          return 2;
        }
        const families = [...new Set(agents.map((a) => a.family))];
        const provenance = `${n} builds by ${agents.length} model${agents.length === 1 ? '' : 's'} (${families.length} famil${families.length === 1 ? 'y' : 'ies'}: ${families.join(', ')}) through rashomon run, ${maxTokens} output tokens max per build.`;
        const run = createRun({ prd, n, provenance, agents: agents.map((a) => `${a.provider}:${a.model}`), root: f.out ? join(String(f.out), 'runs') : undefined });
        log(`run ${run.id}: ${n} builds across ${agents.map((a) => a.provider).join(', ')} (providers known: ${PROVIDERS.join(', ')})`);
        const results = await runBuilds({ spec, runDir: run.dir, n, agents, env, maxTokens, cacheDir: resolve('.rashomon', 'cache'), noCache: !!f['no-cache'], transport: io.transport, log });
        const okCount = results.filter((x) => x.ok).length;
        if (okCount < 2) throw new Error(`only ${okCount} build(s) met the output contract; need at least 2 to compare`);
        return finish(await reportRun(run.dir, { includeSpec: !!f['include-spec'], probe, png: !f['no-png'], judge, env, transport: io.transport, log }));
      }
      case 'init': {
        const prd = pos[1];
        if (!prd || !existsSync(prd)) throw new Error('init needs a PRD file: rashomon init prd.md');
        const agent = String(f.agent || 'Claude Code subagent');
        const run = createRun({ prd, n, provenance: `${n} independent ${agent} builds (one model family), each given only the PRD and the output contract.`, agents: Array(n).fill(agent) });
        out(`${run.dir}\n`);
        err(`Prompt for every agent: ${join(run.dir, 'PROMPT.md')}\nEach agent writes index.html and assumptions.json into ${join(run.dir, 'build-<k>')}/\nThen: rashomon report ${relative(process.cwd(), run.dir)}\n`);
        return 0;
      }
      case 'report': {
        const dir = pos[1];
        if (!dir) throw new Error('report needs a run folder: rashomon report .rashomon/runs/<id>');
        return finish(await reportRun(dir, { prd: f.prd ? String(f.prd) : undefined, includeSpec: !!f['include-spec'], probe, png: !f['no-png'], outDir: f.out ? String(f.out) : undefined, judge, env, transport: io.transport, log }));
      }
      case 'demo': {
        const base = resolve(String(f.out || 'rashomon-demo'));
        const [v1, v2] = DEMO_RUNS;
        const a = await reportRun(v1, { includeSpec: true, probe: 'off', png: !!f.png, outDir: join(base, 'loan-v1') });
        const b = await reportRun(v2, { includeSpec: true, probe: 'off', png: !!f.png, outDir: join(base, 'loan-v2') });
        if (format === 'json') {
          out(`${JSON.stringify({ before: a.report.entropy, after: b.report.entropy }, null, 2)}\n`);
        } else {
          out(`Demo: the bundled loan-application PRD (fictional lender), before and after pinning its forks.\n${a.report.provenance}\n\n`);
          out(renderTerminal(a.report, { color, limit: 8 }));
          out(`\nAfter adding the suggested Decisions block to the PRD and rebuilding:\nSpec Entropy ${a.report.entropy.score} -> ${b.report.entropy.score} (${b.report.entropy.label}). ${b.report.entropy.diverged} of ${b.report.entropy.points} decisions still diverge.\n`);
          out(`\nOpen ${relative(io.cwd ?? process.cwd(), join(base, 'loan-v1', 'report.html'))} (and loan-v2/) in a browser.\n`);
        }
        return failOver !== null && a.report.entropy.score > failOver ? 1 : 0;
      }
      case 'serve': {
        const dir = pos[1];
        if (!dir || !existsSync(dir)) throw new Error('serve needs a run folder');
        const s = await serve(dir, { port: f.port ? int(f.port, 0, 1, 65535, 'port') : 0 });
        out(`Serving ${dir} at ${s.url} (local only). Builds run sandboxed with no network. Ctrl+C to stop.\n`);
        await new Promise(() => {});
        return 0;
      }
      case 'mcp': {
        const { startMcp } = await import('./mcp.js');
        await startMcp({ env });
        return 0;
      }
      default:
        err(`Unknown command "${cmd}".\n\n${HELP}`);
        return 2;
    }
  } catch (e) {
    err(`rashomon: ${/** @type {Error} */ (e).message}\n`);
    return 2;
  }
}
