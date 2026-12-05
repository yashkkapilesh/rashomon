# Five builds split on 17 of 21 decisions

[![Spec Entropy 85/100 fractured](https://img.shields.io/badge/spec%20entropy-85%2F100%20fractured-E8432A)](https://github.com/yashkkapilesh/rashomon)

**Spec Entropy 85/100 (fractured).** Same PRD, different products. The spec leaves the important calls to whoever builds it.

17 of 21 decision points diverged across 5 builds. 3 cosmetic choices were left to defaults and not scored.

## Ranked forks

| Fork | Decision | Variants (builds) | Severity | PRD |
| --- | --- | --- | --- | --- |
| F1 | What happens when the user submits with nothing filled in? | Blocked, with inline field errors (A); Blocked, with one summary message (B); Blocked with a browser alert (C); Submit is disabled until valid (D); Blocked by the browser's built-in field… (E) | high | probe |
| F2 | What happens with invalid input (letters in a number field, a negative amount)? | Blocked, with inline field errors (A); Blocked, with one summary message (B); Blocked with a browser alert (C); Submit is disabled until valid (D); Blocked by the browser's built-in field… (E) | high | probe |
| F3 | What rule decides approval? | Approve if the amount is at most 40% of… (B); Approve if the amount is at most 20% of… (C); Approve if the amount is at most 50% of… (E) | high | L29 |
| F4 | What is the largest amount a user can request? | $50,000 (AD); $35,000 (B); $25,000 (C); $40,000 (E) | high | L23 |
| F5 | How are validation errors shown? | Inline under each field (A); One summary banner per step (B); A browser alert (C); Submit stays disabled until valid (D); The browser's own field bubbles (E) | medium | L28 |
| F6 | What does the user see after a complete, plausible submission? | Application received, decision later (AD); An instant approval (BE); An instant decline (C) | high | probe |
| F7 | What is the smallest amount a user can request? | $1,000 (ADE); $2,000 (B); $500 (C) | high | L23 |
| F8 | Which repayment terms are offered? | 12 to 60 months in 12-month steps (AD); 24, 36 or 48 months (B); 12, 36 or 60 months (C); 36 or 60 months (E) | medium | L24 |
| F9 | When does the applicant get a decision? | Instantly on screen (BCE); Later, by email (AD) | high | L29 |
| F10 | Is the form one page or several steps? | One page (ACE); Three steps with a progress label (B); An intro screen, then one page (D) | medium | L30 |
| F11 | What does a new user see first? | Every field on one screen (ACE); A short first step (B); An intro screen, no fields yet (D) | medium | probe |
| F12 | What is the minimum applicant age? | 18 (ABDE); 21 (C) | high | L19 |
| F13 | Is income a required field? | Required (ABDE); Optional (C) | high | L26 |
| F14 | Is a rate or monthly payment shown before submitting? | APR from 7.9% with a live monthly payme… (ACE); Nothing shown (BD) | medium | L32 |
| F15 | Is a half-finished application saved? | Not saved (ACE); Saved in the browser as you type (BD) | medium | L31 |
| F16 | Which loan purposes can be chosen? | Consolidate debt, big purchase, home, s… (BDE); Debt consolidation, home improvement, c… (AC) | low | L23 |
| F17 | Is a phone number required? | Required (ACE); Not collected (BD) | low | L25 |
| F18 | How is credit-check consent captured? | agreed | high | L27 |
| F19 | Is employment status collected? | agreed | medium | L26 |
| F20 | Which currency are amounts in? | agreed | low | L19 |
| F21 | Can two people apply together? | agreed | low | L37 |

## Suggested PRD patch

Placeholders use the most common build choice. Replace each with the call you want.

```markdown
## Decisions

- What happens when the user submits with nothing filled in? [decide: Blocked, with inline field errors / Blocked, with one summary message / Blocked with a browser alert / ...].
- What happens with invalid input (letters in a number field, a negative amount)? [decide: Blocked, with inline field errors / Blocked, with one summary message / Blocked with a browser alert / ...].
- What rule decides approval? [decide: Approve if the amount is at most 40% of annual income / Approve if the amount is at most 20% of annual income / Approve if the amount is at most 50% of annual income]. (pins line 29)
- What is the largest amount a user can request? $50,000. (pins line 23)
- How are validation errors shown? [decide: Inline under each field / One summary banner per step / A browser alert / ...]. (pins line 28)
- What does the user see after a complete, plausible submission? Application received, decision later.
- What is the smallest amount a user can request? $1,000. (pins line 23)
- Which repayment terms are offered? 12 to 60 months in 12-month steps. (pins line 24)
- When does the applicant get a decision? Instantly on screen. (pins line 29)
- Is the form one page or several steps? One page. (pins line 30)
- What does a new user see first? Every field on one screen.
- What is the minimum applicant age? 18. (pins line 19)
- Is income a required field? Required. (pins line 26)
- Is a rate or monthly payment shown before submitting? APR from 7.9% with a live monthly payment. (pins line 32)
- Is a half-finished application saved? Not saved. (pins line 31)
- Which loan purposes can be chosen? Consolidate debt, big purchase, home, something else. (pins line 23)
- Is a phone number required? Required. (pins line 25)
```

## Provenance

Illustrative fixture: five hand-specified builds written by scripts/make-fixture.js to show the method offline. They are not model outputs. A real run needs provider keys (rashomon run) or the Claude Code skill (/rashomon).

Low entropy means consistent, not correct.

<sub>rashomon, part of the PM tools family: https://github.com/yashkkapilesh/rashomon</sub>
