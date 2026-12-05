# Suggested PRD patch

Spec Entropy 11/100 (consistent). 2 forks to pin.

Each placeholder is the most common build choice. That makes it popular, not right: replace it with the call you actually want. This file quotes your PRD; keep it local.

## F1: Which loan purposes can be chosen?

Line 23: "1. The applicant chooses how much they want to borrow."

- Consolidate debt, big purchase, home, something else (builds B, D, E)
- Debt consolidation, home improvement, car, medical, other (builds A, C)

Add: Which loan purposes can be chosen? Consolidate debt, big purchase, home, something else.

## F2: What does the application reference look like?

Line 50: "- Outcome after submit: "Application received". No instant decision; we email a decision within 1 business day."

- FL- plus five digits (builds A, C, E)
- Four characters, dash, two digits (builds B)

Add: What does the application reference look like? FL- plus five digits.

## Paste at the end of the PRD

```markdown
## Decisions

- Which loan purposes can be chosen? Consolidate debt, big purchase, home, something else. (pins line 23)
- What does the application reference look like? FL- plus five digits. (pins line 50)
```
