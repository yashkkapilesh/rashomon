---
name: rashomon
description: Measure how much a PRD or spec leaves undecided by having several independent subagents build it, then scoring Spec Entropy with the rashomon CLI. Use when the user says "/rashomon", "run rashomon on this PRD", "how ambiguous is this spec", "what did I forget to decide", "spec entropy", or "would different agents build the same thing from this PRD".
---

# rashomon: same PRD, N builds, what did you forget to decide?

You will run a real, keyless rashomon run inside Claude Code: N independent subagents each build the PRD, then the deterministic CLI clusters their decisions and scores the spec. Be honest in your summary: these builds come from one model family.

## Steps

1. **Find the PRD.** Use the file the user named. If none, ask for one. Default N is 5 (3 if the user says cheap or quick).

2. **Make the run folder.**
   ```bash
   npx rashomon init <prd.md> --n 5
   ```
   It prints the run folder, e.g. `.rashomon/runs/20261205-101500-1a2b3c4d`. It contains `PROMPT.md` (the output contract plus the PRD with line numbers) and empty `build-1` ... `build-5` folders.
   If `npx rashomon` is unavailable, create the same layout yourself: copy the PRD to `<run>/spec.md`, write the contract from the rashomon README ("The output contract") followed by the line-numbered PRD into `<run>/PROMPT.md`, and make the empty `build-k` folders.

3. **Spawn N subagents in parallel, in one message**, one per build folder. Give each exactly this task and nothing else (no hints about what the others do, no opinions about the right answers):
   > Read `<run>/PROMPT.md` and follow it exactly. Write two files into `<run>/build-<k>/`: `index.html` (one self-contained file, no external URLs, no network calls) and `assumptions.json` (every decision the PRD did not specify, with `key`, `question`, `choice`, `value`, `prd_line`, `prd_quote`, `category`, `severity`). Do not read any other build-* folder. Reply only "done".
   Independence matters: never let one subagent see another's output.

4. **Score it.**
   ```bash
   npx rashomon report <run> --format md
   ```
   This probes each build in an offline Playwright sandbox when Playwright is installed (screenshots, empty/invalid/valid submits), then writes `report.html`, `card.svg`, `forks.json`, `report.md`, `badge.md` and `patch.md` in the run folder.

5. **Write the commentary** (short, after the CLI output):
   - The Spec Entropy number and band, and the top 3 forks in plain words, each with the PRD line.
   - Say "consistent", never "correct", for low scores.
   - Say how the builds were produced: "N independent Claude Code subagent builds (one model family)". Cross-family runs need API keys and `rashomon run`.
   - Offer the Decisions block from `patch.md`, and suggest re-running after the user pins the forks; the score should fall.
   - Do not invent forks the CLI did not report.

## Notes

- Nothing leaves the machine except what the subagents already see. Reports omit PRD text unless `--include-spec`; `patch.md` quotes the PRD and is for the user only.
- `npx rashomon serve <run>` opens a local viewer where each build can be clicked through, sandboxed.
