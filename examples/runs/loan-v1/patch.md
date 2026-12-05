# Suggested PRD patch

Spec Entropy 85/100 (fractured). 17 forks to pin.

Each placeholder is the most common build choice. That makes it popular, not right: replace it with the call you actually want. This file quotes your PRD; keep it local.

## F1: What happens when the user submits with nothing filled in?

- Blocked, with inline field errors (builds A)
- Blocked, with one summary message (builds B)
- Blocked with a browser alert (builds C)
- Submit is disabled until valid (builds D)
- Blocked by the browser's built-in field check (builds E)

Add: What happens when the user submits with nothing filled in? [decide: Blocked, with inline field errors / Blocked, with one summary message / Blocked with a browser alert / ...].

## F2: What happens with invalid input (letters in a number field, a negative amount)?

- Blocked, with inline field errors (builds A)
- Blocked, with one summary message (builds B)
- Blocked with a browser alert (builds C)
- Submit is disabled until valid (builds D)
- Blocked by the browser's built-in field check (builds E)

Add: What happens with invalid input (letters in a number field, a negative amount)? [decide: Blocked, with inline field errors / Blocked, with one summary message / Blocked with a browser alert / ...].

## F3: What rule decides approval?

Line 29: "7. After submitting, the applicant sees the outcome of their application."

- Approve if the amount is at most 40% of annual income (builds B)
- Approve if the amount is at most 20% of annual income (builds C)
- Approve if the amount is at most 50% of annual income (builds E)

Add: What rule decides approval? [decide: Approve if the amount is at most 40% of annual income / Approve if the amount is at most 20% of annual income / Approve if the amount is at most 50% of annual income].

## F4: What is the largest amount a user can request?

Line 23: "1. The applicant chooses how much they want to borrow."

- $50,000 (builds A, D)
- $35,000 (builds B)
- $25,000 (builds C)
- $40,000 (builds E)

Add: What is the largest amount a user can request? $50,000.

## F5: How are validation errors shown?

Line 28: "6. The form validates input and tells the applicant what to fix."

- Inline under each field (builds A)
- One summary banner per step (builds B)
- A browser alert (builds C)
- Submit stays disabled until valid (builds D)
- The browser's own field bubbles (builds E)

Add: How are validation errors shown? [decide: Inline under each field / One summary banner per step / A browser alert / ...].

## F6: What does the user see after a complete, plausible submission?

- Application received, decision later (builds A, D)
- An instant approval (builds B, E)
- An instant decline (builds C)

Add: What does the user see after a complete, plausible submission? Application received, decision later.

## F7: What is the smallest amount a user can request?

Line 23: "1. The applicant chooses how much they want to borrow."

- $1,000 (builds A, D, E)
- $2,000 (builds B)
- $500 (builds C)

Add: What is the smallest amount a user can request? $1,000.

## F8: Which repayment terms are offered?

Line 24: "2. The applicant chooses a repayment term."

- 12 to 60 months in 12-month steps (builds A, D)
- 24, 36 or 48 months (builds B)
- 12, 36 or 60 months (builds C)
- 36 or 60 months (builds E)

Add: Which repayment terms are offered? 12 to 60 months in 12-month steps.

## F9: When does the applicant get a decision?

Line 29: "7. After submitting, the applicant sees the outcome of their application."

- Instantly on screen (builds B, C, E)
- Later, by email (builds A, D)

Add: When does the applicant get a decision? Instantly on screen.

## F10: Is the form one page or several steps?

Line 30: "8. The application should feel quick; long forms lose people."

- One page (builds A, C, E)
- Three steps with a progress label (builds B)
- An intro screen, then one page (builds D)

Add: Is the form one page or several steps? One page.

## F11: What does a new user see first?

- Every field on one screen (builds A, C, E)
- A short first step (builds B)
- An intro screen, no fields yet (builds D)

Add: What does a new user see first? Every field on one screen.

## F12: What is the minimum applicant age?

Line 19: "First-time borrowers in the US, aged 18 and over, applying on a phone or a laptop."

- 18 (builds A, B, D, E)
- 21 (builds C)

Add: What is the minimum applicant age? 18.

## F13: Is income a required field?

Line 26: "4. We collect employment and income information so underwriting can assess affordability."

- Required (builds A, B, D, E)
- Optional (builds C)

Add: Is income a required field? Required.

## F14: Is a rate or monthly payment shown before submitting?

Line 32: "10. Show the applicant what the loan will cost them."

- APR from 7.9% with a live monthly payment (builds A, C, E)
- Nothing shown (builds B, D)

Add: Is a rate or monthly payment shown before submitting? APR from 7.9% with a live monthly payment.

## F15: Is a half-finished application saved?

Line 31: "9. Applicants who leave halfway should not have to start over."

- Not saved (builds A, C, E)
- Saved in the browser as you type (builds B, D)

Add: Is a half-finished application saved? Not saved.

## F16: Which loan purposes can be chosen?

Line 23: "1. The applicant chooses how much they want to borrow."

- Consolidate debt, big purchase, home, something else (builds B, D, E)
- Debt consolidation, home improvement, car, medical, other (builds A, C)

Add: Which loan purposes can be chosen? Consolidate debt, big purchase, home, something else.

## F17: Is a phone number required?

Line 25: "3. We collect the applicant's personal details: full name, date of birth, email and phone."

- Required (builds A, C, E)
- Not collected (builds B, D)

Add: Is a phone number required? Required.

## Paste at the end of the PRD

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
