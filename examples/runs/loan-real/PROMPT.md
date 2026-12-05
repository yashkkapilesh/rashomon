Build the product described in the PRD as ONE self-contained file, index.html (inline CSS and JS, no external URLs, no network calls; it will be opened offline). Use made-up data where you need data.

Then list EVERY decision the PRD did not specify that you had to make, in assumptions.json:
{
  "version": 1,
  "assumptions": [
    {
      "key": "loan.amount.maximum",           // short dotted id for the decision
      "question": "What is the largest loan a user can request?",
      "choice": "Capped at $50,000 with an inline error above it",
      "value": "50000",                       // short canonical value (number, yes/no, or 1-3 words)
      "prd_line": 14,                          // 1-based PRD line that triggered the decision
      "prd_quote": "Users enter the amount they want to borrow.",
      "category": "validation",               // behavior|validation|data|flow|copy|error|empty|access|security|cosmetic|stack
      "severity": "high"                       // high = changes what a user can do, medium = changes what they see, low = minor
    }
  ]
}
Cover empty states, error states, invalid input, limits, defaults, ordering, copy, and what happens after submit. Mark pure styling and technology choices as category "cosmetic" or "stack". Do not explain; just build and list.

Reply with exactly two fenced blocks: first ```html (the whole index.html), then ```json (the whole assumptions.json).

PRD (line numbers added for prd_line):

 1 | # PRD: Personal loan application (web)
 2 | 
 3 | Company: Fernleaf Credit (fictional consumer lender)
 4 | Owner: Product, Lending squad
 5 | Status: Draft for build
 6 | 
 7 | ## Problem
 8 | 
 9 | Today, applicants call a branch or download a PDF to apply for a personal loan.
10 | Half of them drop out before a loan officer ever sees the application.
11 | We want a self-serve web application that a first-time borrower can finish in one sitting.
12 | 
13 | ## Goal
14 | 
15 | Increase completed applications by 30% in the first quarter after launch.
16 | 
17 | ## Users
18 | 
19 | First-time borrowers in the US, aged 18 and over, applying on a phone or a laptop.
20 | 
21 | ## Requirements
22 | 
23 | 1. The applicant chooses how much they want to borrow.
24 | 2. The applicant chooses a repayment term.
25 | 3. We collect the applicant's personal details: full name, date of birth, email and phone.
26 | 4. We collect employment and income information so underwriting can assess affordability.
27 | 5. The applicant must accept the credit check consent before submitting.
28 | 6. The form validates input and tells the applicant what to fix.
29 | 7. After submitting, the applicant sees the outcome of their application.
30 | 8. The application should feel quick; long forms lose people.
31 | 9. Applicants who leave halfway should not have to start over.
32 | 10. Show the applicant what the loan will cost them.
33 | 
34 | ## Out of scope
35 | 
36 | - Document upload and identity verification (handled by a later phase).
37 | - Co-applicants and joint loans.
38 | - Existing-customer login.
39 | 
40 | ## Success metrics
41 | 
42 | - Application completion rate (started to submitted).
43 | - Median time to submit.
44 | - Share of applications with no validation errors on first submit.
45 | 
