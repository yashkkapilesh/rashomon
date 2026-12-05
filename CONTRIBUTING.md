# Contributing

Thanks for helping. rashomon is plain ESM JavaScript with JSDoc types, no build step and no runtime dependencies.

## Setup

```bash
git clone https://github.com/yashkkapilesh/rashomon && cd rashomon
npm test          # node --test, no network
npm run lint      # syntax + project rules
node bin/rashomon.js demo
```

Playwright is optional. With it installed (`npm i -D playwright && npx playwright install chromium`), `node scripts/build-examples.js --reprobe --png` re-probes the example builds and renders `card.png`. `node scripts/make-fixture.js` regenerates the illustrative fixture builds.

## Where things live

| Path | What |
| --- | --- |
| `src/contract.js` | the build output contract and validators |
| `src/normalize.js` | key tokens, synonyms, value canonicalisation, cosmetic detection |
| `src/cluster.js` | assumptions + probe outcomes into ranked forks |
| `src/score.js` | Spec Entropy and bands |
| `src/patch.js` | the suggested PRD patch |
| `src/probes.js`, `src/node/probe.js` | probe definitions and the Playwright sandbox |
| `src/node/providers.js` | BYOK providers over raw HTTPS |
| `src/render/` | HTML, SVG card, Markdown, terminal, JSON, badge |

## Adding things

- **A synonym** (two words that should match): add it to `KEY_SYNONYMS` in `src/normalize.js` and a test in `test/core.test.js`.
- **A probe**: add a definition to `PROBES` in `src/probes.js`, its outcome labels to `OUTCOME_LABELS`, and the browser steps to `probeBuild` in `src/node/probe.js`. Probes must stay offline and deterministic.
- **A provider**: add request and response shapes to `requestFor` and `parseResponse` in `src/node/providers.js`, key detection to `detectAgents`, and a fake-transport test. Never add an SDK.

## Demo recording

`docs/demo.tape` is a [vhs](https://github.com/charmbracelet/vhs) script: `vhs docs/demo.tape` writes `docs/demo.gif`.

## Pull requests

Keep changes small, add tests, run `npm run lint && npm test`, and update `CHANGELOG.md`. By contributing you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).
