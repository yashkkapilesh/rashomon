# rashomon

Gives one PRD to several AI coding agents, then shows product managers every decision the spec left open and how far the builds split on it.

[![CI](https://github.com/yashkkapilesh/rashomon/actions/workflows/ci.yml/badge.svg)](https://github.com/yashkkapilesh/rashomon/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-111111)](LICENSE) [![PRs welcome](https://img.shields.io/badge/PRs-welcome-111111)](CONTRIBUTING.md)

![Share card from a real run: Spec Entropy 58 of 100, five builds split on 26 of 44 decisions](examples/runs/loan-real/card.svg)

![The HTML report: the finding, Spec Entropy, the five builds side by side and where their answers differ](docs/report.png)

Same PRD. Five agents. Five different products. Here is what you forgot to decide.

Each agent builds the PRD alone as one HTML/JS file and lists every decision the spec did not make in `assumptions.json`, with the PRD line that caused it. Playwright screenshots each build and probes it offline (empty submit, invalid input, a full valid submission). rashomon groups the answers into **decision forks** (the question, the variants, which builds took which path, the PRD sentence responsible) and scores **Spec Entropy**, 0 to 100: the severity-weighted share of decision points where the builds diverged. You get a ranked fork list and a PRD patch that pins each fork. Pin them, rebuild, and the score drops.

The share card above is from the recorded **real run**: five independent Claude Code subagent builds from one model family. The HTML report screenshot is from the bundled **illustrative fixture**, not from a model run. See [A real run](#a-real-run) and [How the demo was produced](#how-the-demo-was-produced).

## What's new

**v0.1.0 (2026-12-05).** First release: `run`, `init`, `report`, `demo`, `serve` and `mcp` commands; four BYOK providers; an offline Playwright sandbox; deterministic fork clustering with an optional LLM judge; HTML, SVG/PNG card, Markdown, JSON and badge outputs; the `/rashomon` Claude Code skill.

## Quickstart

```bash
npx rashomon demo                         # keyless, offline, bundled example
npx rashomon run prd.md                   # needs at least one provider key
npx rashomon report .rashomon/runs/<id>   # re-render from saved builds
```

From source:

```bash
git clone https://github.com/yashkkapilesh/rashomon && cd rashomon
node bin/rashomon.js demo
```

Node 20 or newer, no runtime dependencies. Playwright is an optional peer: with it, builds get screenshots and probes (`npm i -D playwright && npx playwright install chromium`); without it, rashomon compares assumptions only.

## Sample output

Real output of `rashomon demo`:

```text
Demo: the bundled loan-application PRD (fictional lender), before and after pinning its forks.
Illustrative fixture: five hand-specified builds written by scripts/make-fixture.js to show the method offline. They are not model outputs. A real run needs provider keys (rashomon run) or the Claude Code skill (/rashomon).

Five builds split on 17 of 21 decisions
Spec Entropy 85/100 fractured. 17 of 21 decisions diverged, 3 left to defaults.

Fork  Decision                                       Split     Sev    PRD
F1    What happens when the user submits with nothi… 1/1/1/1/1 high   probe
F2    What happens with invalid input (letters in a… 1/1/1/1/1 high   probe
F3    What rule decides approval?                    1/1/1     high   L29
F4    What is the largest amount a user can request? 2/1/1/1   high   L23
F5    How are validation errors shown?               1/1/1/1/1 medium L28
F6    What does the user see after a complete, plau… 2/2/1     high   probe
F7    What is the smallest amount a user can reques… 3/1/1     high   L23
F8    Which repayment terms are offered?             2/1/1/1   medium L24
... and 13 more in forks.json

After adding the suggested Decisions block to the PRD and rebuilding:
Spec Entropy 85 -> 11 (consistent). 2 of 9 decisions still diverge.
```

In the fixture, the same plausible applicant ($15,000, $72,000 income) is approved by two builds, declined by one and told "decision by email" by two, because the PRD says only "the applicant sees the outcome". Full outputs: [`examples/runs/loan-v1/`](examples/runs/loan-v1) ([report.md](examples/runs/loan-v1/report.md), [forks.json](examples/runs/loan-v1/forks.json), [patch.md](examples/runs/loan-v1/patch.md)) and the pinned rerun in [`examples/runs/loan-v2/`](examples/runs/loan-v2).

## A real run

[`examples/runs/loan-real/`](examples/runs/loan-real) is a real run, made with the `/rashomon` skill path: **5 independent Claude Code subagent builds (one model family)**. Each subagent was given only `PROMPT.md` (the output contract plus the Fernleaf Credit PRD) and could not see the other builds. Nothing in the folder was edited by hand; the report was produced by `rashomon report`.

```
Spec Entropy 58/100 divergent. 26 of 44 decisions diverged, 11 left to defaults.
F1    Consent wording?                               2/1/1/1   high   L27
F2    What APR is shown?                             2/1/1/1   high   L32
F5    How is outcome decided?                        2/2/1     high   L29
```

Even within one model family, five builds picked four different APR ranges and three different rules for deciding the loan, from the same paragraph. Builds from different model families usually disagree more (see Limitations); that needs API keys and `rashomon run`.

## How the demo was produced

Honestly: **`rashomon demo` uses an illustrative fixture** (`loan-v1` and `loan-v2`), so it can show a before/after offline; the real run above is separate. The five builds per run were specified by hand and written by [`scripts/make-fixture.js`](scripts/make-fixture.js) against the fictional Fernleaf Credit PRD ([`examples/loan-application.md`](examples/loan-application.md), and the pinned [`loan-application.v2.md`](examples/loan-application.v2.md)). They are not outputs of any model. Each one is a working single-file prototype whose behaviour matches its `assumptions.json`, and the probe results (`probes.json`) and screenshots were produced by actually running rashomon's Playwright sandbox against them. The fixture exists so the demo runs offline with no keys; it shows the method, not a measurement of any model.

Real runs come from two places:

- **Cross-family runs need keys.** `rashomon run prd.md` with keys for two or more of Anthropic, OpenAI, Gemini and OpenRouter spreads builds across model families. This is the version that answers "would different agents build the same thing?".
- **Keyless inside Claude Code:** `/rashomon prd.md` has Claude Code spawn N parallel subagents that build independently into `.rashomon/runs/<id>/build-k/`, then calls `rashomon report`. Label that result as what it is: N independent Claude Code subagent builds, one model family. One family diverges less than several, so treat it as a lower bound.

## Why not just ask ChatPRD (or an LLM) to review the PRD?

A reviewer guesses where a spec is ambiguous. rashomon observes it: independent builders either made the same call or they did not, and the probes check what each build actually does when you submit nothing, submit garbage or submit a real application. The score is computed by code from those observations, so the same builds always give the same number, and every fork points at the PRD line that caused it.

## How scoring works

| Step | Rule |
| --- | --- |
| Decision point | A fork that at least two builds addressed and that is not cosmetic. Decisions only one build reported are listed as "noticed by one witness", unscored. |
| Diverged | The builds that addressed it chose two or more different canonical values. Probe forks compare observed outcomes. |
| Weight | Severity from the assumptions (highest wins): high 3, medium 2, low 1. Probes: empty submit, invalid input and valid submit are high; first screen is medium. |
| Spec Entropy | `100 × Σ weight(diverged points) / Σ weight(all points)`, rounded. |
| Bands | 0–19 consistent, 20–44 drifting, 45–69 divergent, 70–100 fractured. Low entropy means **consistent, not correct**: five builds can agree on a bad call. |
| Left to defaults | Categories `cosmetic` and `stack` (colour, typeface, framework...) are reported separately and never scored. |
| Ranking | Diverged first, then weight × split (normalised Shannon entropy of the variant sizes), then how many builds addressed it. |

Matching is deterministic: keys are split into tokens (camelCase aware), stemmed, folded through a synonym table (`cap` = `maximum`, `ssn` = `taxid`, `autosave` = `persist`...), sorted, and merged when token sets overlap by Jaccard 0.6 or more, never two keys from one build in one fork. Values are canonicalised (`$50,000` = `50000` = `50k`, `enabled` = `yes`). `--judge` lets an LLM merge keys that mean the same decision but share no words; it sees keys and questions only.

## Method

rashomon borrows two ideas.

- **N-version programming** (Avizienis and Chen, 1977; Avizienis, "The N-Version Approach to Fault-Tolerant Software", IEEE TSE, 1985): independent teams build from one specification so that their differences expose faults. Knight and Leveson (1986) showed the versions were less independent than hoped, and that many shared failures traced back to the specification itself. rashomon turns that finding into the point: where independent builders diverge, the spec was silent.
- **Semantic entropy** (Kuhn, Gal and Farquhar, ICLR 2023; Farquhar et al., Nature 2024): sample several answers, cluster them by meaning, and measure the entropy over clusters rather than over strings. rashomon clusters decisions by meaning (normalised keys and values, optionally an LLM judge) and measures how often, and how evenly, the builds split.

The name is from Kurosawa's 1950 film, in which four witnesses give four incompatible accounts of the same event.

## The output contract

Every build writes exactly two files into its own folder:

- `index.html`: one self-contained file, inline CSS and JS, no external URLs, no network calls. It is opened offline.
- `assumptions.json`:

```json
{
  "version": 1,
  "assumptions": [
    {
      "key": "loan.amount.maximum",
      "question": "What is the largest loan a user can request?",
      "choice": "Capped at $50,000 with an inline error above it",
      "value": "50000",
      "prd_line": 14,
      "prd_quote": "Users enter the amount they want to borrow.",
      "category": "validation",
      "severity": "high"
    }
  ]
}
```

Categories: `behavior`, `validation`, `data`, `flow`, `copy`, `error`, `empty`, `access`, `security`, `cosmetic`, `stack`. Severity: `high` changes what a user can do, `medium` what they see, `low` is minor. Builds that break the contract are listed in the report and excluded from the score.

## Commands

| Command | What it does |
| --- | --- |
| `rashomon run prd.md` | Builds with N agents (`-n 5`, `--cheap` = 3), caches by spec hash, probes, reports. `--dry-run` prints exactly what would be sent. |
| `rashomon init prd.md` | Makes `.rashomon/runs/<id>/` with `PROMPT.md` and empty `build-k/` folders for agents you drive yourself. |
| `rashomon report <run-dir>` | Re-renders from saved builds. `--reprobe`, `--no-probe`, `--judge`, `--include-spec`, `--out`. |
| `rashomon demo` | The bundled fixture, before and after pinning. Keyless, offline. |
| `rashomon serve <run-dir>` | A local viewer on 127.0.0.1: the report plus each build, live and sandboxed. |
| `rashomon mcp` | MCP server on stdio. |

Outputs in the run folder: `report.html`, `card.svg` (and `card.png` with Playwright), `report.md`, `forks.json`, `badge.md`, `patch.md`. `--format json|md` prints JSON or Markdown instead of the terminal summary. `--fail-over N` exits 1 when Spec Entropy is above N.

## Install for your agent harness

- **Claude Code skill:** copy `skill/rashomon/` to `~/.claude/skills/`, then `/rashomon path/to/prd.md`.
- **Codex, Cursor, Gemini CLI:** point the agent at [`skill/rashomon/SKILL.md`](skill/rashomon/SKILL.md); it only needs to run shell commands and start independent sub-tasks.
- **MCP** (any client): `{"mcpServers": {"rashomon": {"command": "npx", "args": ["-y", "rashomon", "mcp"]}}}`. Tools: `rashomon_run` (make a run folder, or build with keys when `build: true`), `rashomon_forks` (read-only Spec Entropy and forks), `rashomon_report` (write every output and return the patch).

## GitHub Action

Gate a PRD in CI on a saved run folder:

```yaml
# .github/workflows/spec-entropy.yml
name: Spec Entropy
on:
  pull_request:
    paths: ['specs/**', '.rashomon/runs/**']
permissions:
  contents: read
jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
      - uses: yashkkapilesh/rashomon@v0.1.0
        with:
          run-dir: .rashomon/runs/checkout-v3
          fail-over: '40'
```

Badge for your README (from `badge.md`): `[![Spec Entropy 85/100 fractured](https://img.shields.io/badge/spec%20entropy-85%2F100%20fractured-E8432A)](https://github.com/yashkkapilesh/rashomon)`.

## Cost notes

A build is one completion per agent: the prompt is the contract plus your PRD (a 2-page PRD is roughly 1,500 to 3,000 input tokens), and the reply is a whole HTML file plus the assumptions, typically 6,000 to 14,000 output tokens. Output dominates. Five builds therefore cost roughly five long completions; `--cheap` runs three with an 8,000-token cap, and `--max-tokens` sets the cap per build (default 16,000). Replies are cached in `.rashomon/cache/` by spec hash, provider, model and slot, so `rashomon report`, re-rendering and re-running an unchanged spec cost nothing. `--judge` adds one short completion. The Claude Code skill uses your Claude Code plan instead of API keys.

## Privacy

- Nothing is sent anywhere unless you run `rashomon run` with a provider key set, or `--judge`. The demo, `report`, `init`, `serve` and the MCP read tools make no network calls.
- `rashomon run` sends each provider the output contract and your PRD with line numbers, nothing else; `--dry-run` prints it. `--judge` sends assumption keys and questions only.
- Builds run in an offline Playwright context that can load nothing but their own `index.html`.
- Shareable outputs (`report.html`, `card.svg`, `forks.json`, `report.md`, `badge.md`) leave PRD text out by default and use line numbers; `--include-spec` quotes it (the bundled demo does, as the PRD is fictional). `patch.md` quotes the PRD and is meant for you.
- Keys come from environment variables only, never logged or written to disk, HTTPS only.

## Configuration

| Variable | Purpose |
| --- | --- |
| `ANTHROPIC_API_KEY` | Anthropic |
| `OPENAI_API_KEY`, `OPENAI_BASE_URL` | OpenAI or a compatible HTTPS endpoint |
| `GEMINI_API_KEY` or `GOOGLE_API_KEY` | Google Gemini |
| `OPENROUTER_API_KEY` | OpenRouter (defaults to three models from different families) |
| `RASHOMON_<PROVIDER>_MODEL` | override the model; for OpenRouter a comma-separated list |
| `NO_COLOR` | plain terminal output |

## Limitations

- Agents self-report their assumptions. A build can make a decision without listing it; the probes catch some of that (they observe behaviour), not all.
- Matching is lexical by default. Keys with no shared words after synonyms ("co-applicant" vs "joint loan") stay separate unless you use `--judge`; an over-eager match can merge two related decisions.
- Probes are heuristics for form-shaped products (fields, a submit control, a result). Dashboards, games or multi-page apps get screenshots and the first-screen probe, but less from the others.
- One model family understates entropy: builds from the same family share defaults. Use several families for a real measure.
- Entropy measures agreement, not quality. A low score says the spec was consistent enough to build the same thing, not that it is a good thing.
- The bundled demo is an illustrative fixture, not a measurement.

## Roadmap

- Probes for tables, search and empty lists.
- An embedding-free semantic matcher for values ("whole dollars" vs "integers").
- `rashomon diff` between two runs, fork by fork.
- Per-fork screenshots of the moment the builds diverge.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md): add a synonym, a probe or a provider. `docs/demo.tape` records the terminal demo with vhs. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md); report security issues privately as described in [SECURITY.md](SECURITY.md).

## Part of the PM tools family

Small, local-first, deterministic tools for product managers:

- [momtest-lint](https://github.com/yashkkapilesh/momtest-lint): grades the interviewer, not the interview, with a deterministic Interviewer Score
- [contradiction-miner](https://github.com/yashkkapilesh/contradiction-miner): research synthesis that surfaces disagreement instead of averaging it away
- [pulse](https://github.com/yashkkapilesh/pulse): what the internet said about your product in the last 30 days
- [churn-autopsy](https://github.com/yashkkapilesh/churn-autopsy): a cause-of-death certificate for every customer you lost
- [interview-copilot](https://github.com/yashkkapilesh/interview-copilot): a quiet side-panel co-pilot for live customer interviews
- [prdroast](https://github.com/yashkkapilesh/prdroast): a deterministic 12-dimension PRD critic with a shareable score card
- [reqlint](https://github.com/yashkkapilesh/reqlint): ESLint for requirements, with EARS/INCOSE rules and SARIF
- [spec-bridge](https://github.com/yashkkapilesh/spec-bridge): compile a PRD into Spec Kit and OpenSpec specs
- [receipts](https://github.com/yashkkapilesh/receipts): an evidence-graded PRD, every claim linked to its source
- [edge-oracle](https://github.com/yashkkapilesh/edge-oracle): turns a user story into a ranked edge-case matrix
- [spec-drift](https://github.com/yashkkapilesh/spec-drift): did we build what we specified?
- [trace-graph](https://github.com/yashkkapilesh/trace-graph): why does this feature exist? Traceability from quote to release
- [rice-calibrate](https://github.com/yashkkapilesh/rice-calibrate): a forecasting score for RICE estimates
- [hippo-detector](https://github.com/yashkkapilesh/hippo-detector): roadmap provenance: where each item really came from
- [premortem](https://github.com/yashkkapilesh/premortem): a red-team panel for product bets
- [roadmap-timemachine](https://github.com/yashkkapilesh/roadmap-timemachine): churn analytics for roadmaps
- [statusd](https://github.com/yashkkapilesh/statusd): cross-tool status diffs, written for three audiences
- [decision-ledger](https://github.com/yashkkapilesh/decision-ledger): product decision records that do not vanish into Slack
- [meeting-receipt](https://github.com/yashkkapilesh/meeting-receipt): the cost and outcome of every meeting
- [alignment-radar](https://github.com/yashkkapilesh/alignment-radar): a misalignment heatmap across stakeholders
- [exec-lens](https://github.com/yashkkapilesh/exec-lens): docs rewritten for any audience
- [ab-sanity](https://github.com/yashkkapilesh/ab-sanity): would your A/B test survive a stats reviewer?
- [track-audit](https://github.com/yashkkapilesh/track-audit): tracking plan vs code
- [metric-tree](https://github.com/yashkkapilesh/metric-tree): north-star metric decomposition
- [launch-gate](https://github.com/yashkkapilesh/launch-gate): launch readiness in CI
- [post-launch-review](https://github.com/yashkkapilesh/post-launch-review): an open post-launch evaluation
- [screen2process](https://github.com/yashkkapilesh/screen2process): as-is processes from screen recordings
- [uat-runner](https://github.com/yashkkapilesh/uat-runner): from acceptance criteria to a recorded UAT run
- [rules-archaeologist](https://github.com/yashkkapilesh/rules-archaeologist): business rules recovered from legacy code
- [change-impact](https://github.com/yashkkapilesh/change-impact): BRD diff and impact analysis
- [pm-wrapped](https://github.com/yashkkapilesh/pm-wrapped): a year-in-review for PMs
- [pm-bench](https://github.com/yashkkapilesh/pm-bench): an open benchmark of LLMs on PM work
- [product-sense-daily](https://github.com/yashkkapilesh/product-sense-daily): a daily product-sense puzzle
- [pm-interview-gym](https://github.com/yashkkapilesh/pm-interview-gym): mock PM interviews
- [product-md](https://github.com/yashkkapilesh/product-md): one product context folder for every agent and tool
- [rashomon](https://github.com/yashkkapilesh/rashomon): **this repo**

If rashomon showed you a decision you forgot to make, a star helps other PMs find it. Thank you!

## License

[MIT](LICENSE) © 2026 yashkkapilesh

The HTML report and share card embed two fonts under the SIL Open Font License 1.1: [Schibsted Grotesk](src/assets/fonts/OFL-SchibstedGrotesk.txt) and [JetBrains Mono](src/assets/fonts/OFL-JetBrainsMono.txt), in `src/assets/fonts/`.
