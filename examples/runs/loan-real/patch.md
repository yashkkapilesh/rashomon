# Suggested PRD patch

Spec Entropy 58/100 (divergent). 26 forks to pin.

Each placeholder is the most common build choice. That makes it popular, not right: replace it with the call you actually want. This file quotes your PRD; keep it local.

## F1: Consent wording?

Line 27: "5. The applicant must accept the credit check consent before submitting."

- Authorize credit report, hard inquiry may affect score (builds B, E)
- Agree to credit check, may affect score (builds A)
- Authorize credit report, may affect score (builds C)
- Checkbox: agree Fernleaf may perform a credit check (builds D)

Add: Consent wording? Authorize credit report, hard inquiry may affect score.

## F2: What APR is shown?

Line 32: "10. Show the applicant what the loan will cost them."

- Fixed by term, 8.99%-12.99%, shown as estimate (builds C, E)
- Made-up fixed APR by term, 9.9% to 13.9% (builds A)
- Fixed made-up APR per term, 8.99% to 14.49% (builds B)
- Fixed made-up APR tiered by amount: 11.99/9.99/8.99% (builds D)

Add: What APR is shown? Fixed by term, 8.99%-12.99%, shown as estimate.

## F3: After result?

Line 29: "7. After submitting, the applicant sees the outcome of their application."

- Button to start new application (builds D)
- Result persists; button starts a new application and clears data (builds E)

Add: After result? [decide: Button to start new application / Result persists; button starts a new application and clears data].

## F4: When is cost shown?

Line 32: "10. Show the applicant what the loan will cost them."

- Live on step 1 and on review (builds A)
- Recalculates on every amount/term change (builds D)

Add: When is cost shown? [decide: Live on step 1 and on review / Recalculates on every amount/term change].

## F5: How is outcome decided?

Line 29: "7. After submitting, the applicant sees the outcome of their application."

- Instant mock rules on debt-to-income: >60% or unemployed/no income declined, >40% or amount >$25k review, else approved (builds A, B)
- Simulated DTI: <=36% pre-approved, <=50% review, else declined (builds C, E)
- Simulated: decline if income<12k or DTI>40%, review if >25%, else approve (builds D)

Add: How is outcome decided? Instant mock rules on debt-to-income: >60% or unemployed/no income declined, >40% or amount >$25k review, else approved.

## F6: Is consent prechecked?

Line 27: "5. The applicant must accept the credit check consent before submitting."

- Unchecked by default (builds B, E)
- Unchecked, error if submitting without it (builds D)

Add: Is consent prechecked? Unchecked by default.

## F7: Which outcomes?

Line 29: "7. After submitting, the applicant sees the outcome of their application."

- Pre-approved, under review, declined (builds A, D)
- Conditionally approved, Under review, Declined (builds B)

Add: Which outcomes? Pre-approved, under review, declined.

## F8: How do they resume?

Line 31: "9. Applicants who leave halfway should not have to start over."

- Automatically restored to last step on reload (builds A, D)
- Return to saved step with 'Welcome back' banner and Start over link (builds B)
- Resumes at saved step with welcome-back banner and Start over link (builds C)
- 'Welcome back' note when progress restored (builds E)

Add: How do they resume? Automatically restored to last step on reload.

## F9: Outcome copy?

Line 29: "7. After submitting, the applicant sees the outcome of their application."

- Title, explanation, email follow-up timing, reference number (builds C, E)
- Headline, explanation, emailed follow-up, review within 2 business days (builds A)
- Email next steps; review within 2 business days; decline letter within 30 days (builds D)

Add: Outcome copy? Title, explanation, email follow-up timing, reference number.

## F10: When does validation run?

Line 28: "6. The form validates input and tells the applicant what to fix."

- On Continue/Submit per step (builds A, E)
- On Continue/Submit per step, inline messages, focus first error (builds C, D)
- On blur and on Continue; first error field focused (builds B)

Add: When does validation run? On Continue/Submit per step.

## F11: How is the form split?

Line 30: "8. The application should feel quick; long forms lose people."

- 4 steps: loan, about you, work/income, review (builds A, C, D)
- 4 steps: loan, about you, work/income, review+consent, with progress bar (builds B, E)

Add: How is the form split? 4 steps: loan, about you, work/income, review.

## F12: Status options?

Line 26: "4. We collect employment and income information so underwriting can assess affordability."

- Full-time, part-time, self-employed, retired, unemployed, student (builds A, D, E)
- Employed, Self-employed, Retired, Student, Not employed (builds B)

Add: Status options? Full-time, part-time, self-employed, retired, unemployed, student.

## F13: Income limits?

Line 26: "4. We collect employment and income information so underwriting can assess affordability."

- 0 to $10,000,000 (builds A, B, D)
- Under $10,000,000; zero allowed (builds C)
- 0 to $10,000,000; unemployed allowed to submit (builds E)

Add: Income limits? 0 to $10,000,000.

## F14: How are errors shown?

Line 28: "6. The form validates input and tells the applicant what to fix."

- Red inline message under field, red border (builds B, D)
- Inline messages, red borders, summary count, focus first error (builds A)

Add: How are errors shown? Red inline message under field, red border.

## F15: Does saved data expire?

Line 31: "9. Applicants who leave halfway should not have to start over."

- Never expires; cleared only on starting new application (builds A, C)
- Never expires (builds B)

Add: Does saved data expire? Never expires; cleared only on starting new application.

## F16: Cost with invalid amount?

Line 32: "10. Show the applicant what the loan will cost them."

- Prompt to enter amount in range (builds A)
- Placeholder prompt instead of numbers (builds D)

Add: Cost with invalid amount? [decide: Prompt to enter amount in range / Placeholder prompt instead of numbers].

## F17: Age check?

Line 19: "First-time borrowers in the US, aged 18 and over, applying on a phone or a laptop."

- Must be 18+, reject age over 120 (builds A, B, D, E)
- Must be 18+, reject over 120 (builds C)

Add: Age check? Must be 18+, reject age over 120.

## F18: What happens with invalid input (letters in a number field, a negative amount)?

- Moves on to another step (builds A, B, C, D)
- Blocked, with inline field errors (builds E)

Add: What happens with invalid input (letters in a number field, a negative amount)? Moves on to another step.

## F19: What does the user see after a complete, plausible submission?

- Moves on to another step (builds A, B, C, D)
- No submit control found (builds E)

Add: What does the user see after a complete, plausible submission? Moves on to another step.

## F20: Default amount?

Line 23: "1. The applicant chooses how much they want to borrow."

- Prefilled $5,000 (builds A, D, E)
- Prefilled $10,000 (builds B, C)

Add: Default amount? Prefilled $5,000.

## F21: Email validation?

Line 25: "3. We collect the applicant's personal details: full name, date of birth, email and phone."

- Simple x@y.z pattern (builds A, C, D)
- Simple pattern x@y.zz (builds B, E)

Add: Email validation? Simple x@y.z pattern.

## F22: Is the cost an estimate?

Line 32: "10. Show the applicant what the loan will cost them."

- Labeled estimate dependent on credit check (builds B, D, E)
- Estimate only, final rate depends on credit check (builds C)

Add: Is the cost an estimate? Labeled estimate dependent on credit check.

## F23: What cost figures?

Line 32: "10. Show the applicant what the loan will cost them."

- Monthly payment, APR, total interest, total repaid, live-updating (builds A, B, E)
- Monthly payment, APR, total interest, total repaid; live updating (builds C)

Add: What cost figures? Monthly payment, APR, total interest, total repaid, live-updating.

## F24: When is employer required?

Line 26: "4. We collect employment and income information so underwriting can assess affordability."

- Only for employed statuses (builds A, B, D, E)
- Only for employed statuses (builds C)

Add: When is employer required? Only for employed statuses.

## F25: How is amount chosen?

Line 23: "1. The applicant chooses how much they want to borrow."

- Number input, step $100 (builds A, B, C)
- Numeric text field (builds D, E)

Add: How is amount chosen? Number input, step $100.

## F26: Reference number?

Line 29: "7. After submitting, the applicant sees the outcome of their application."

- Random FL-XXXXXX (builds A, B, D)
- FL- plus 6 random chars (builds C, E)

Add: Reference number? Random FL-XXXXXX.

## Paste at the end of the PRD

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
