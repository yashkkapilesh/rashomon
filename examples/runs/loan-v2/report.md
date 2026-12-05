# Five builds split on 2 of 9 decisions

[![Spec Entropy 11/100 consistent](https://img.shields.io/badge/spec%20entropy-11%2F100%20consistent-1F9D55)](https://github.com/yashkkapilesh/rashomon)

**Spec Entropy 11/100 (consistent).** The builds mostly agree. That makes the spec consistent, not correct.

2 of 9 decision points diverged across 5 builds. 1 cosmetic choices were left to defaults and not scored.

## Ranked forks

| Fork | Decision | Variants (builds) | Severity | PRD |
| --- | --- | --- | --- | --- |
| F1 | Which loan purposes can be chosen? | Consolidate debt, big purchase, home, s… (BDE); Debt consolidation, home improvement, c… (AC) | low | L23 |
| F2 | What does the application reference look like? | FL- plus five digits (ACE); Four characters, dash, two digits (B) | low | L50 |
| F3 | How is credit-check consent captured? | agreed | high | L27 |
| F4 | What happens when the user submits with nothing filled in? | agreed | high | probe |
| F5 | What happens with invalid input (letters in a number field, a negative amount)? | agreed | high | probe |
| F6 | What does the user see after a complete, plausible submission? | agreed | high | probe |
| F7 | Is income entered per year or per month? | agreed | medium | L26 |
| F8 | What does a new user see first? | agreed | medium | probe |
| F9 | Which currency are amounts in? | agreed | low | L23 |

## Suggested PRD patch

Placeholders use the most common build choice. Replace each with the call you want.

```markdown
## Decisions

- Which loan purposes can be chosen? Consolidate debt, big purchase, home, something else. (pins line 23)
- What does the application reference look like? FL- plus five digits. (pins line 50)
```

## Provenance

Illustrative fixture: five hand-specified builds written by scripts/make-fixture.js to show the method offline. They are not model outputs. A real run needs provider keys (rashomon run) or the Claude Code skill (/rashomon).

Low entropy means consistent, not correct.

<sub>rashomon, part of the PM tools family: https://github.com/yashkkapilesh/rashomon</sub>
