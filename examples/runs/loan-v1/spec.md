# PRD: Personal loan application (web)

Company: Fernleaf Credit (fictional consumer lender)
Owner: Product, Lending squad
Status: Draft for build

## Problem

Today, applicants call a branch or download a PDF to apply for a personal loan.
Half of them drop out before a loan officer ever sees the application.
We want a self-serve web application that a first-time borrower can finish in one sitting.

## Goal

Increase completed applications by 30% in the first quarter after launch.

## Users

First-time borrowers in the US, aged 18 and over, applying on a phone or a laptop.

## Requirements

1. The applicant chooses how much they want to borrow.
2. The applicant chooses a repayment term.
3. We collect the applicant's personal details: full name, date of birth, email and phone.
4. We collect employment and income information so underwriting can assess affordability.
5. The applicant must accept the credit check consent before submitting.
6. The form validates input and tells the applicant what to fix.
7. After submitting, the applicant sees the outcome of their application.
8. The application should feel quick; long forms lose people.
9. Applicants who leave halfway should not have to start over.
10. Show the applicant what the loan will cost them.

## Out of scope

- Document upload and identity verification (handled by a later phase).
- Co-applicants and joint loans.
- Existing-customer login.

## Success metrics

- Application completion rate (started to submitted).
- Median time to submit.
- Share of applications with no validation errors on first submit.
