# Changelog

## Unreleased

- Add expandable witness screenshots, section navigation, accessible comparison tables, and clearer mobile captions.
- Make agreed decision links open complete details and preserve full variant descriptions.
- Clarify the real-run share card and illustrative report screenshot in the README.

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-05

### Added
- `rashomon run prd.md`: builds one PRD with N agents (default 5, `--cheap` for 3) across Anthropic, OpenAI, Gemini and OpenRouter, BYOK over raw HTTPS, with a per-build token cap and a cache keyed by spec hash.
- Strict output contract per build: one offline `index.html` plus `assumptions.json`, each build in an isolated temp folder.
- Offline Playwright sandbox (optional peer): screenshots plus first-screen, empty-submit, invalid-input and valid-submit probes.
- Deterministic fork clustering (key normalisation, synonyms, Jaccard merge, value canonicalisation) and an optional LLM judge.
- Spec Entropy score (severity-weighted share of diverged decision points), cosmetic choices reported separately as "left to defaults".
- Outputs: HTML report, SVG and PNG share card, Markdown, `forks.json`, badge, and `patch.md` with a Decisions block.
- `rashomon report`, `rashomon init`, `rashomon demo`, `rashomon serve` (sandboxed local viewer), `rashomon mcp` (stdio MCP server with `rashomon_run`, `rashomon_forks`, `rashomon_report`).
- Claude Code skill `/rashomon` for a keyless path with parallel subagents.
- Fictional loan-application PRD and an illustrative fixture run, before and after pinning.
