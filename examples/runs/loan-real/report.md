# Five builds split on 26 of 44 decisions

[![Spec Entropy 58/100 divergent](https://img.shields.io/badge/spec%20entropy-58%2F100%20divergent-E8432A)](https://github.com/yashkkapilesh/rashomon)

**Spec Entropy 58/100 (divergent).** The builds diverge on most decisions the spec left open.

26 of 44 decision points diverged across 5 builds. 11 cosmetic choices were left to defaults and not scored.

## Ranked forks

| Fork | Decision | Variants (builds) | Severity | PRD |
| --- | --- | --- | --- | --- |
| F1 | Consent wording? | Authorize credit report, hard inquiry m… (BE); Agree to credit check, may affect score (A); Authorize credit report, may affect sco… (C); Checkbox: agree Fernleaf may perform a… (D) | high | L27 |
| F2 | What APR is shown? | Fixed by term, 8.99%-12.99%, shown as e… (CE); Made-up fixed APR by term, 9.9% to 13.9% (A); Fixed made-up APR per term, 8.99% to 14… (B); Fixed made-up APR tiered by amount: 11.… (D) | high | L32 |
| F3 | After result? | Button to start new application (D); Result persists; button starts a new ap… (E) | medium | L29 |
| F4 | When is cost shown? | Live on step 1 and on review (A); Recalculates on every amount/term change (D) | medium | L32 |
| F5 | How is outcome decided? | Instant mock rules on debt-to-income: >… (AB); Simulated DTI: <=36% pre-approved, <=50… (CE); Simulated: decline if income<12k or DTI… (D) | high | L29 |
| F6 | Is consent prechecked? | Unchecked by default (BE); Unchecked, error if submitting without… (D) | high | L27 |
| F7 | Which outcomes? | Pre-approved, under review, declined (AD); Conditionally approved, Under review, D… (B) | high | L29 |
| F8 | How do they resume? | Automatically restored to last step on… (AD); Return to saved step with 'Welcome back… (B); Resumes at saved step with welcome-back… (C); 'Welcome back' note when progress resto… (E) | medium | L31 |
| F9 | Outcome copy? | Title, explanation, email follow-up tim… (CE); Headline, explanation, emailed follow-u… (A); Email next steps; review within 2 busin… (D) | medium | L29 |
| F10 | When does validation run? | On Continue/Submit per step (AE); On Continue/Submit per step, inline mes… (CD); On blur and on Continue; first error fi… (B) | medium | L28 |
| F11 | How is the form split? | 4 steps: loan, about you, work/income,… (ACD); 4 steps: loan, about you, work/income,… (BE) | high | L30 |
| F12 | Status options? | Full-time, part-time, self-employed, re… (ADE); Employed, Self-employed, Retired, Stude… (B) | high | L26 |
| F13 | Income limits? | 0 to $10,000,000 (ABD); Under $10,000,000; zero allowed (C); 0 to $10,000,000; unemployed allowed to… (E) | medium | L26 |
| F14 | How are errors shown? | Red inline message under field, red bor… (BD); Inline messages, red borders, summary c… (A) | medium | L28 |
| F15 | Does saved data expire? | Never expires; cleared only on starting… (AC); Never expires (B) | medium | L31 |
| F16 | Cost with invalid amount? | Prompt to enter amount in range (A); Placeholder prompt instead of numbers (D) | low | L32 |
| F17 | Age check? | Must be 18+, reject age over 120 (ABDE); Must be 18+, reject over 120 (C) | high | L19 |
| F18 | What happens with invalid input (letters in a number field, a negative amount)? | Moves on to another step (ABCD); Blocked, with inline field errors (E) | high | probe |
| F19 | What does the user see after a complete, plausible submission? | Moves on to another step (ABCD); No submit control found (E) | high | probe |
| F20 | Default amount? | Prefilled $5,000 (ADE); Prefilled $10,000 (BC) | medium | L23 |
| F21 | Email validation? | Simple x@y.z pattern (ACD); Simple pattern x@y.zz (BE) | medium | L25 |
| F22 | Is the cost an estimate? | Labeled estimate dependent on credit ch… (BDE); Estimate only, final rate depends on cr… (C) | medium | L32 |
| F23 | What cost figures? | Monthly payment, APR, total interest, t… (ABE); Monthly payment, APR, total interest, t… (C) | medium | L32 |
| F24 | When is employer required? | Only for employed statuses (ABDE); Only for employed statuses (C) | medium | L26 |
| F25 | How is amount chosen? | Number input, step $100 (ABC); Numeric text field (DE) | low | L23 |
| F26 | Reference number? | Random FL-XXXXXX (ABD); FL- plus 6 random chars (CE) | low | L29 |
| F27 | Largest loan amount? | agreed | high | L23 |
| F28 | Smallest loan amount? | agreed | high | L23 |
| F29 | Which terms are offered? | agreed | high | L24 |
| F30 | What happens when the user submits with nothing filled in? | agreed | high | probe |
| F31 | Is PII stored unencrypted locally? | agreed | high | L31 |
| F32 | Where is consent? | agreed | high | L27 |
| F33 | Which employment fields? | agreed | high | L26 |
| F34 | Can go back? | agreed | medium | L30 |
| F35 | Default term? | agreed | medium | L24 |
| F36 | Phone validation? | agreed | medium | L25 |
| F37 | What does a new user see first? | agreed | medium | probe |
| F38 | Are fees included? | agreed | medium | L32 |
| F39 | Name validation? | agreed | medium | L25 |
| F40 | What increments are allowed? | agreed | medium | L23 |
| F41 | Income period? | agreed | medium | L26 |
| F42 | After submit on reload? | agreed | medium | L29 |
| F43 | Is there a review step? | agreed | medium | L27 |
| F44 | Instrument success metrics? | agreed | low | L42 |

## Suggested PRD patch

Placeholders use the most common build choice. Replace each with the call you want.

```markdown
## Decisions

- Consent wording? Authorize credit report, hard inquiry may affect score. (pins line 27)
- What APR is shown? Fixed by term, 8.99%-12.99%, shown as estimate. (pins line 32)
- After result? [decide: Button to start new application / Result persists; button starts a new application and clears data]. (pins line 29)
- When is cost shown? [decide: Live on step 1 and on review / Recalculates on every amount/term change]. (pins line 32)
- How is outcome decided? Instant mock rules on debt-to-income: >60% or unemployed/no income declined, >40% or amount >$25k review, else approved. (pins line 29)
- Is consent prechecked? Unchecked by default. (pins line 27)
- Which outcomes? Pre-approved, under review, declined. (pins line 29)
- How do they resume? Automatically restored to last step on reload. (pins line 31)
- Outcome copy? Title, explanation, email follow-up timing, reference number. (pins line 29)
- When does validation run? On Continue/Submit per step. (pins line 28)
- How is the form split? 4 steps: loan, about you, work/income, review. (pins line 30)
- Status options? Full-time, part-time, self-employed, retired, unemployed, student. (pins line 26)
- Income limits? 0 to $10,000,000. (pins line 26)
- How are errors shown? Red inline message under field, red border. (pins line 28)
- Does saved data expire? Never expires; cleared only on starting new application. (pins line 31)
- Cost with invalid amount? [decide: Prompt to enter amount in range / Placeholder prompt instead of numbers]. (pins line 32)
- Age check? Must be 18+, reject age over 120. (pins line 19)
- What happens with invalid input (letters in a number field, a negative amount)? Moves on to another step.
- What does the user see after a complete, plausible submission? Moves on to another step.
- Default amount? Prefilled $5,000. (pins line 23)
- Email validation? Simple x@y.z pattern. (pins line 25)
- Is the cost an estimate? Labeled estimate dependent on credit check. (pins line 32)
- What cost figures? Monthly payment, APR, total interest, total repaid, live-updating. (pins line 32)
- When is employer required? Only for employed statuses. (pins line 26)
- How is amount chosen? Number input, step $100. (pins line 23)
- Reference number? Random FL-XXXXXX. (pins line 29)
```

## Provenance

5 independent Claude Code subagent builds (one model family), each given only the PRD and the output contract.

Low entropy means consistent, not correct.

<sub>rashomon, part of the PM tools family: https://github.com/yashkkapilesh/rashomon</sub>
