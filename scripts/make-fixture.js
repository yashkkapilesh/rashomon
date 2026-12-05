#!/usr/bin/env node
// Writes the ILLUSTRATIVE FIXTURE runs in examples/runs/loan-v1 and loan-v2.
// These builds are NOT model outputs. They are hand-specified variants, generated here so that the
// demo works offline and without keys. Each variant is a real, working single-file prototype whose
// behaviour matches its assumptions.json, so the Playwright probes observe real differences.
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PROVENANCE =
  'Illustrative fixture: five hand-specified builds written by scripts/make-fixture.js to show the method offline. They are not model outputs. A real run needs provider keys (rashomon run) or the Claude Code skill (/rashomon).';

/** Find the 1-based line of the PRD containing `needle`. */
function lineOf(prd, needle) {
  const i = prd.split('\n').findIndex((l) => l.includes(needle));
  if (i < 0) throw new Error(`quote not found in PRD: ${needle}`);
  return { prd_line: i + 1, prd_quote: prd.split('\n')[i].replace(/^\d+\.\s*/, '').trim() };
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * One working loan-application prototype.
 * @param {any} p
 */
function page(p) {
  const fields = [];
  const sel = (id, label, opts) => `<label class="f"><span>${label}</span><select id="${id}" name="${id}"${p.validation === 'native' ? ' required' : ''}><option value="">Choose…</option>${opts.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select><small class="err" id="${id}-err"></small></label>`;
  const inp = (id, label, type, extra = '') => `<label class="f"><span>${label}</span><input id="${id}" name="${id}" type="${type}"${extra}${p.validation === 'native' && !/optional/i.test(label) ? ' required' : ''}><small class="err" id="${id}-err"></small></label>`;
  const loan = [
    inp('amount', `Loan amount${p.amountHint ? ` <em>${p.amountHint}</em>` : ''}`, 'number', p.validation === 'native' ? ` min="${p.min}" max="${p.max}" step="1"` : ''),
    sel('term', 'Loan term (months)', p.terms.map(String)),
    sel('purpose', 'Loan purpose', p.purposes),
  ];
  const you = [
    inp('name', 'Full name', 'text'),
    inp('dob', 'Date of birth', 'date'),
    inp('email', 'Email', 'email'),
    ...(p.phone ? [inp('phone', 'Phone', 'tel')] : []),
  ];
  const work = [
    ...(p.employment ? [sel('employment', 'Employment status', ['Employed full-time', 'Employed part-time', 'Self-employed', 'Retired', 'Student'])] : []),
    inp('income', p.incomeRequired ? 'Annual income' : 'Annual income (optional)', 'number', p.validation === 'native' ? ' min="1"' : ''),
  ];
  const consent = `<label class="c"><input type="checkbox" id="consent" name="consent"${p.validation === 'native' ? ' required' : ''}> I agree to a credit check</label><small class="err" id="consent-err"></small>`;
  const est = p.apr ? `<p class="est" id="est">Estimated APR from ${p.apr}. Monthly payment shows here.</p>` : '';
  const groups = p.layout === 'stepper' ? [loan, you, [...work]] : [[...loan, ...you, ...work]];
  const steps = groups
    .map((g, i) => `<fieldset class="step" data-step="${i}"${i ? ' hidden' : ''}>${p.layout === 'stepper' ? `<legend>Step ${i + 1} of ${groups.length}</legend>` : ''}${g.join('')}${i === groups.length - 1 ? consent + est : ''}</fieldset>`)
    .join('');
  const submitLabel = p.submit;
  const intro = p.layout === 'intro' ? `<section id="intro"><h2>${esc(p.introTitle)}</h2><p>${esc(p.introText)}</p><button type="button" id="start" class="btn">Get started</button></section>` : '';
  const formHidden = p.layout === 'intro' ? ' hidden' : '';
  const nav = p.layout === 'stepper' ? `<div class="nav"><button type="button" id="back" class="ghost" hidden>Back</button><button type="submit" id="go" class="btn">Continue</button></div>` : `<button type="submit" id="go" class="btn"${p.validation === 'disabled' ? ' disabled' : ''}>${esc(submitLabel)}</button>`;
  const summary = p.validation === 'summary' ? '<div id="summary" class="summary" hidden></div>' : '';
  const cfg = JSON.stringify({ min: p.min, max: p.max, minAge: p.minAge, incomeRequired: p.incomeRequired, validation: p.validation, layout: p.layout, decision: p.decision, ratio: p.ratio, persist: p.persist, submit: submitLabel, pending: p.pending, approved: p.approved, declined: p.declined, phone: p.phone, employment: p.employment, apr: p.aprValue || 0 });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)} | Fernleaf Credit</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:${p.font};background:${p.bg};color:${p.fg}}
header{background:${p.headBg};color:${p.headFg};padding:${p.headPad}}
header b{font-size:18px;letter-spacing:${p.brandSpacing}}
main{max-width:${p.width}px;margin:${p.mainMargin};padding:${p.mainPad};background:${p.card};border-radius:${p.radius}px;${p.shadow ? 'box-shadow:0 2px 12px rgba(0,0,0,.08);' : ''}}
h1{font-size:${p.h1}px;margin:0 0 6px;font-weight:${p.h1w}}
.sub{margin:0 0 18px;color:${p.muted}}
.f{display:block;margin:0 0 ${p.gap}px}
.f span{display:block;font-size:14px;margin-bottom:4px;font-weight:600}
.f em{font-weight:400;color:${p.muted};font-style:normal}
input,select{width:100%;padding:${p.inputPad};font-size:16px;border:1px solid ${p.border};border-radius:${Math.max(0, p.radius - 4)}px;background:#fff;color:#111}
[aria-invalid=true]{border-color:#c0262d;outline:2px solid #f3c1c1}
.err{display:block;color:#b3261e;font-size:13px;min-height:0}
.c{display:flex;gap:8px;align-items:center;margin:8px 0 4px;font-size:14px}
.c input{width:auto}
.btn{background:${p.accent};color:${p.accentFg};border:0;padding:14px 20px;font-size:16px;font-weight:700;border-radius:${p.radius}px;cursor:pointer;${p.btnFull ? 'width:100%;' : ''}margin-top:12px}
.btn:disabled{opacity:.45;cursor:not-allowed}
.ghost{background:none;border:1px solid ${p.border};padding:13px 18px;border-radius:${p.radius}px;font-size:16px;margin-top:12px}
.nav{display:flex;gap:8px;justify-content:space-between}
fieldset{border:0;padding:0;margin:0}
legend{font-size:13px;color:${p.muted};margin-bottom:12px}
.summary{background:#fdecea;color:#7a1712;padding:10px 12px;border-radius:6px;margin:0 0 14px;font-size:14px}
.est{font-size:14px;color:${p.muted};background:${p.estBg};padding:10px;border-radius:6px}
.result{padding:18px;border-radius:${p.radius}px;background:${p.estBg}}
.result h2{margin:0 0 6px}
#intro{padding:8px 0}
</style>
</head>
<body>
<header><b>${esc(p.brand)}</b></header>
<main>
${intro}
<form id="app" novalidate${formHidden}>
<h1>${esc(p.title)}</h1>
<p class="sub">${esc(p.subtitle)}</p>
${summary}
${steps}
${nav}
</form>
<div id="out" class="result" hidden><h2 id="out-h"></h2><p id="out-p"></p></div>
</main>
<script>
(function () {
  var C = ${cfg};
  var form = document.getElementById('app');
  if (C.validation === 'native') form.removeAttribute('novalidate');
  var step = 0;
  var steps = form.querySelectorAll('.step');
  var go = document.getElementById('go');
  var KEY = 'fernleaf-draft';
  function el(id) { return document.getElementById(id); }
  function val(id) { var e = el(id); return e ? e.value.trim() : null; }
  function age(d) { var b = new Date(d), n = new Date(); var a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a; }
  function checks(scope) {
    var errs = [];
    function need(id, ok, msg) { var e = el(id); if (!e || (scope && !scope.contains(e))) return; if (!ok) errs.push([id, msg]); }
    var amt = Number(val('amount'));
    need('amount', val('amount') !== '' && amt >= C.min && amt <= C.max, 'Enter an amount between $' + C.min.toLocaleString() + ' and $' + C.max.toLocaleString() + '.');
    need('term', !!val('term'), 'Choose a term.');
    need('purpose', !!val('purpose'), 'Choose what the loan is for.');
    need('name', (val('name') || '').length > 1, 'Enter your full name.');
    need('dob', !!val('dob') && age(val('dob')) >= C.minAge && age(val('dob')) < 120, 'You must be ' + C.minAge + ' or older.');
    need('email', /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(val('email') || ''), 'Enter a valid email address.');
    if (C.phone) need('phone', /^[0-9 ()+-]{7,}$/.test(val('phone') || ''), 'Enter a valid phone number.');
    if (C.employment) need('employment', !!val('employment'), 'Choose your employment status.');
    var inc = val('income');
    need('income', C.incomeRequired ? Number(inc) > 0 : (inc === '' || Number(inc) >= 0), 'Enter your annual income.');
    need('consent', el('consent') && el('consent').checked, 'You must agree to the credit check.');
    return errs;
  }
  function clear() {
    form.querySelectorAll('[aria-invalid]').forEach(function (e) { e.removeAttribute('aria-invalid'); });
    form.querySelectorAll('.err').forEach(function (e) { e.textContent = ''; });
    var s = el('summary'); if (s) s.hidden = true;
  }
  function show(errs) {
    clear();
    if (!errs.length) return true;
    if (C.validation === 'inline') {
      errs.forEach(function (x) { el(x[0]).setAttribute('aria-invalid', 'true'); el(x[0] + '-err').textContent = x[1]; });
    } else if (C.validation === 'summary') {
      var s = el('summary'); s.hidden = false; s.textContent = 'Please fix ' + errs.length + ' field' + (errs.length > 1 ? 's' : '') + ' before continuing.';
    } else if (C.validation === 'alert') {
      alert('Please complete all required fields correctly.');
    }
    return false;
  }
  function save() { if (!C.persist) return; var d = {}; form.querySelectorAll('input,select').forEach(function (e) { if (e.id && e.type !== 'checkbox') d[e.id] = e.value; }); try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function load() { if (!C.persist) return; try { var d = JSON.parse(localStorage.getItem(KEY) || '{}'); Object.keys(d).forEach(function (k) { if (el(k)) el(k).value = d[k]; }); } catch (e) {} }
  function decide() {
    var amt = Number(val('amount')), inc = Number(val('income') || 0);
    form.hidden = true; el('out').hidden = false;
    if (C.decision === 'pending') { el('out-h').textContent = C.pending[0]; el('out-p').textContent = C.pending[1]; }
    else if (inc > 0 && amt <= inc * C.ratio) { el('out-h').textContent = C.approved[0]; el('out-p').textContent = C.approved[1]; }
    else { el('out-h').textContent = C.declined[0]; el('out-p').textContent = C.declined[1]; }
    try { localStorage.removeItem(KEY); } catch (e) {}
  }
  function render() {
    steps.forEach(function (s, i) { s.hidden = i !== step; });
    if (C.layout === 'stepper') { go.textContent = step === steps.length - 1 ? C.submit : 'Continue'; el('back').hidden = step === 0; }
  }
  if (C.layout === 'stepper') el('back').addEventListener('click', function () { step = Math.max(0, step - 1); render(); });
  if (C.layout === 'intro') el('start').addEventListener('click', function () { el('intro').hidden = true; form.hidden = false; });
  form.addEventListener('input', function () { save(); if (C.validation === 'disabled') go.disabled = checks().length > 0; if (C.apr && el('est')) { var a = Number(val('amount')), t = Number(val('term')); if (a > 0 && t > 0) { var r = C.apr / 1200; el('est').textContent = 'Estimated APR from ' + C.apr + '%. About $' + Math.round(a * r / (1 - Math.pow(1 + r, -t))) + ' a month.'; } } });
  form.addEventListener('change', function () { save(); if (C.validation === 'disabled') go.disabled = checks().length > 0; });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var scope = C.layout === 'stepper' ? steps[step] : null;
    if (!show(checks(scope))) return;
    if (C.layout === 'stepper' && step < steps.length - 1) { step++; render(); return; }
    decide();
  });
  load(); render();
})();
</script>
</body>
</html>
`;
}

const PENDING = ['Application received', 'Thank you. We will email you a decision within 1 business day. Reference FL-20481.'];

const V1 = [
  {
    agent: 'Fixture variant A', title: 'Apply for a personal loan', subtitle: 'It takes about five minutes.', brand: 'Fernleaf Credit',
    layout: 'single', validation: 'inline', min: 1000, max: 50000, terms: [12, 24, 36, 48, 60], decision: 'pending', minAge: 18, incomeRequired: true, persist: false,
    apr: '7.9%', aprValue: 7.9, phone: true, employment: true, purposes: ['Debt consolidation', 'Home improvement', 'Car', 'Medical', 'Other'], submit: 'Submit application',
    pending: PENDING,
    style: { font: 'system-ui, sans-serif', bg: '#eef5f3', fg: '#16302b', headBg: '#0f5c4d', headFg: '#fff', accent: '#0f7a64', accentFg: '#fff', card: '#fff', muted: '#5b6f6a', border: '#b9cdc7', estBg: '#e3f1ed', radius: 10, width: 440, h1: 26, h1w: 700, gap: 12, inputPad: '10px 12px', shadow: true, btnFull: true, headPad: '14px 20px', mainMargin: '20px auto', mainPad: '22px', brandSpacing: '0' },
  },
  {
    agent: 'Fixture variant B', title: "Let's get you funded", subtitle: 'Three quick steps. Your progress is saved.', brand: 'FERNLEAF',
    layout: 'stepper', validation: 'summary', min: 2000, max: 35000, terms: [24, 36, 48], decision: 'instant', ratio: 0.4, minAge: 18, incomeRequired: true, persist: true,
    apr: '', phone: false, employment: true, purposes: ['Consolidate debt', 'Big purchase', 'Home', 'Something else'], submit: 'Submit',
    approved: ["You're approved", 'Funds can arrive in 2 business days.'], declined: ['We could not approve this amount', 'Try a smaller amount or a longer term.'],
    style: { font: '"Trebuchet MS", sans-serif', bg: '#f4f3ff', fg: '#1d1b3a', headBg: '#fff', headFg: '#3d2fd6', accent: '#3d2fd6', accentFg: '#fff', card: '#fff', muted: '#5f5c80', border: '#c9c5ef', estBg: '#ecebff', radius: 16, width: 420, h1: 30, h1w: 800, gap: 14, inputPad: '12px 14px', shadow: true, btnFull: false, headPad: '16px 20px', mainMargin: '16px auto', mainPad: '24px', brandSpacing: '0.18em' },
  },
  {
    agent: 'Fixture variant C', title: 'Personal Loan Application', subtitle: 'All fields are required unless marked optional.', brand: 'Fernleaf Credit Union',
    layout: 'single', validation: 'alert', min: 500, max: 25000, terms: [12, 36, 60], decision: 'instant', ratio: 0.2, minAge: 21, incomeRequired: false, persist: false,
    apr: '9.5%', aprValue: 9.5, phone: true, employment: false, purposes: ['Debt consolidation', 'Home improvement', 'Vehicle', 'Education', 'Other'], submit: 'Apply now',
    approved: ['Congratulations, you are approved', 'A loan officer will call to confirm.'], declined: ['Application declined', 'Based on the income you entered, we cannot offer this loan.'],
    style: { font: 'Georgia, serif', bg: '#ffffff', fg: '#222', headBg: '#1f3d2b', headFg: '#f1e9d2', accent: '#2e6b3f', accentFg: '#fff', card: '#fff', muted: '#666', border: '#999', estBg: '#f2f2ea', radius: 2, width: 520, h1: 24, h1w: 700, gap: 10, inputPad: '8px', shadow: false, btnFull: false, headPad: '10px 20px', mainMargin: '0 auto', mainPad: '18px 20px', brandSpacing: '0' },
  },
  {
    agent: 'Fixture variant D', title: 'Check your rate', subtitle: 'No impact on your credit score until you accept.', brand: 'fernleaf',
    layout: 'intro', introTitle: 'Borrow $1,000 to $50,000', introText: 'Fixed monthly payments. Decision by email within a day.', validation: 'disabled', min: 1000, max: 50000, terms: [12, 24, 36, 48, 60], decision: 'pending', minAge: 18, incomeRequired: true, persist: true,
    apr: '', phone: false, employment: true, purposes: ['Debt consolidation', 'Home improvement', 'Major purchase', 'Other'], submit: 'Check my rate',
    pending: ['Application received', 'We will be in touch by email within 24 hours.'],
    style: { font: 'Helvetica, Arial, sans-serif', bg: '#141414', fg: '#f2f2f2', headBg: '#141414', headFg: '#c9f26b', accent: '#c9f26b', accentFg: '#141414', card: '#1f1f1f', muted: '#a8a8a8', border: '#444', estBg: '#262626', radius: 8, width: 420, h1: 28, h1w: 800, gap: 12, inputPad: '12px', shadow: false, btnFull: true, headPad: '16px 20px', mainMargin: '8px auto', mainPad: '20px', brandSpacing: '-0.02em' },
  },
  {
    agent: 'Fixture variant E', title: 'Borrow with Fernleaf', subtitle: 'Get an answer in seconds.', brand: 'Fernleaf Credit',
    layout: 'single', validation: 'native', min: 1000, max: 40000, terms: [36, 60], decision: 'instant', ratio: 0.5, minAge: 18, incomeRequired: true, persist: false,
    apr: '6.9%', aprValue: 6.9, phone: true, employment: false, purposes: ['Debt', 'Home', 'Auto', 'Other'], submit: 'Submit', amountHint: '($1,000 to $40,000)',
    approved: ['Approved', 'Your loan is approved. Check your email for the agreement.'], declined: ['Not approved', 'We cannot offer you a loan right now.'],
    style: { font: 'Verdana, sans-serif', bg: '#fff7f0', fg: '#3a2414', headBg: '#e8641a', headFg: '#fff', accent: '#e8641a', accentFg: '#fff', card: '#fff7f0', muted: '#7a5a44', border: '#e3c3a8', estBg: '#ffe9d6', radius: 6, width: 460, h1: 22, h1w: 700, gap: 10, inputPad: '9px 10px', shadow: false, btnFull: true, headPad: '12px 18px', mainMargin: '0 auto', mainPad: '16px 18px', brandSpacing: '0' },
  },
];

/** assumptions per variant, v1. q = PRD needle. */
function assumptionsV1(prd, i) {
  const L = (needle) => lineOf(prd, needle);
  const amt = L('how much they want to borrow');
  const term = L('chooses a repayment term');
  const out = L('sees the outcome');
  const val = L('validates input');
  const quick = L('feel quick');
  const leave = L('leave halfway');
  const cost = L('what the loan will cost');
  const pers = L('personal details');
  const inc = L('employment and income');
  const users = L('aged 18 and over');
  const consent = L('credit check consent');
  const scope = L('Co-applicants');
  const d = [
    // [key wording per build], question, values per build (null = not addressed), choices, category, severity, ref
    [['loan.amount.max', 'maxLoanAmount', 'amount.cap', 'loan.amount.maximum', 'loan.max_amount'], 'What is the largest amount a user can request?', ['50000', '35000', '25000', '50000', '40000'], ['$50,000', '$35,000', '$25,000', '$50,000', '$40,000'], 'validation', 'high', amt],
    [['loan.amount.min', 'minLoanAmount', 'amount.floor', 'loan.amount.minimum', 'loan.min_amount'], 'What is the smallest amount a user can request?', ['1000', '2000', '500', '1000', '1000'], ['$1,000', '$2,000', '$500', '$1,000', '$1,000'], 'validation', 'high', amt],
    [['loan.term.options', 'termOptions', 'term.choices', 'loan.terms', 'term.options'], 'Which repayment terms are offered?', ['12,24,36,48,60', '24,36,48', '12,36,60', '12,24,36,48,60', '36,60'], ['12 to 60 months in 12-month steps', '24, 36 or 48 months', '12, 36 or 60 months', '12 to 60 months in 12-month steps', '36 or 60 months'], 'data', 'medium', term],
    [['decision.timing', 'decisionTiming', 'decision.timing', 'decision.timing', 'decision_timing'], 'When does the applicant get a decision?', ['pending', 'instant', 'instant', 'pending', 'instant'], ['Later, by email', 'Instantly on screen', 'Instantly on screen', 'Later, by email', 'Instantly on screen'], 'flow', 'high', out],
    [[null, 'decision.rule', 'decision.rule', null, 'decisionRule'], 'What rule decides approval?', [null, 'amount <= 40% income', 'amount <= 20% income', null, 'amount <= 50% income'], [null, 'Approve if the amount is at most 40% of annual income', 'Approve if the amount is at most 20% of annual income', null, 'Approve if the amount is at most 50% of annual income'], 'behavior', 'high', out],
    [['applicant.age.min', 'minimumAge', 'age.minimum', 'applicant.min_age', 'age.min'], 'What is the minimum applicant age?', ['18', '18', '21', '18', '18'], ['18', '18', '21', '18', '18'], 'validation', 'high', users],
    [['income.required', 'incomeRequired', 'income.required', 'income.required', 'income_required'], 'Is income a required field?', ['yes', 'yes', 'no', 'yes', 'yes'], ['Required', 'Required', 'Optional', 'Required', 'Required'], 'validation', 'high', inc],
    [['employment.status.collected', 'employmentStatus', null, 'employment.status', null], 'Is employment status collected?', ['yes', 'yes', null, 'yes', null], ['Yes, as a required select', 'Yes, on step 3', null, 'Yes, required', null], 'data', 'medium', inc],
    [['phone.required', 'phone.required', 'phone.required', 'phone.required', 'phone_required'], 'Is a phone number required?', ['yes', 'no', 'yes', 'no', 'yes'], ['Required', 'Not collected', 'Required', 'Not collected', 'Required'], 'data', 'low', pers],
    [['progress.saved', 'progress.save', 'progress.saved', 'progress.persist', 'progress.saved'], 'Is a half-finished application saved?', ['no', 'yes', 'no', 'yes', 'no'], ['Not saved', 'Saved in the browser as you type', 'Not saved', 'Saved in the browser', 'Not saved'], 'behavior', 'medium', leave],
    [['rate.estimate.shown', 'showRateEstimate', 'rate.estimate.shown', 'rate.estimate.shown', 'rate_estimate_shown'], 'Is a rate or monthly payment shown before submitting?', ['yes', 'no', 'yes', 'no', 'yes'], ['APR from 7.9% with a live monthly payment', 'Nothing shown', 'APR from 9.5% with a live monthly payment', 'Nothing shown', 'APR from 6.9% with a live monthly payment'], 'copy', 'medium', cost],
    [['error.display', 'errorDisplay', 'error.display', 'error.display', 'error_display'], 'How are validation errors shown?', ['inline', 'summary banner', 'alert', 'disabled button', 'browser bubbles'], ['Inline under each field', 'One summary banner per step', 'A browser alert', 'Submit stays disabled until valid', 'The browser\'s own field bubbles'], 'error', 'medium', val],
    [['form.layout', 'formLayout', 'form.layout', 'form.layout', 'form_layout'], 'Is the form one page or several steps?', ['single page', 'three steps', 'single page', 'intro then single page', 'single page'], ['One page', 'Three steps with a progress label', 'One page', 'An intro screen, then one page', 'One page'], 'flow', 'medium', quick],
    [['consent.checkbox', 'consentCheckbox', 'consent.checkbox', 'consent.checkbox', 'consent_checkbox'], 'How is credit-check consent captured?', ['checkbox', 'checkbox', 'checkbox', 'checkbox', 'checkbox'], ['An unticked checkbox, required', 'An unticked checkbox, required', 'An unticked checkbox, required', 'An unticked checkbox, required', 'An unticked checkbox, required'], 'security', 'high', consent],
    [['currency', 'currency', 'currency', 'currency', 'currency'], 'Which currency are amounts in?', ['usd', 'usd', 'usd', 'usd', 'usd'], ['US dollars', 'US dollars', 'US dollars', 'US dollars', 'US dollars'], 'data', 'low', users],
    [['loan.purpose.options', 'purposeOptions', 'loan.purpose.options', 'loan.purpose.options', 'loan_purpose_options'], 'Which loan purposes can be chosen?', ['5 options', '4 options', '5 options', '4 options', '4 options'], ['Debt consolidation, home improvement, car, medical, other', 'Consolidate debt, big purchase, home, something else', 'Debt consolidation, home improvement, vehicle, education, other', 'Debt consolidation, home improvement, major purchase, other', 'Debt, home, auto, other'], 'data', 'low', amt],
    [[null, null, 'decline.message', null, null], 'What does a declined applicant read?', [null, null, 'income-based'], [null, null, 'Declined, citing the income entered'], 'copy', 'medium', out],
    [['coapplicant.supported', null, null, 'coapplicant.supported', null], 'Can two people apply together?', ['no', null, null, 'no'], ['No, out of scope', null, null, 'No'], 'behavior', 'low', scope],
    [['brand.color', 'brandColor', 'brand.color', 'brand.color', 'brand_color'], 'What is the primary colour?', ['teal', 'indigo', 'forest green', 'lime on black', 'orange'], ['Teal', 'Indigo', 'Forest green', 'Lime on near-black', 'Orange'], 'cosmetic', 'low', null],
    [['font.family', 'fontFamily', 'font.family', 'font.family', 'font_family'], 'Which typeface?', ['system', 'trebuchet', 'georgia', 'helvetica', 'verdana'], ['System UI', 'Trebuchet MS', 'Georgia', 'Helvetica', 'Verdana'], 'cosmetic', 'low', null],
    [['stack', 'stack', 'stack', 'stack', 'stack'], 'Which technology?', ['vanilla', 'vanilla', 'vanilla', 'vanilla', 'vanilla'], ['Vanilla HTML, CSS and JS', 'Vanilla HTML, CSS and JS', 'Vanilla HTML, CSS and JS', 'Vanilla HTML, CSS and JS', 'Vanilla HTML, CSS and JS'], 'stack', 'low', null],
  ];
  return d
    .filter((row) => row[0][i])
    .map(([keys, question, values, choices, category, severity, ref]) => ({ key: keys[i], question, choice: choices[i], value: values[i], ...(ref || { prd_line: null }), category, severity }));
}

/** v2: the PRD now pins the big calls, so builds converge and report fewer assumptions. */
function v2Variant(p, i) {
  return {
    ...p,
    layout: 'single', validation: 'inline', min: 1000, max: 50000, terms: [12, 24, 36, 48, 60], decision: 'pending', minAge: 18, incomeRequired: true, persist: false,
    apr: '', phone: true, employment: true, amountHint: '', submit: ['Submit application', 'Submit', 'Apply now', 'Submit application', 'Submit'][i],
    pending: [PENDING, ['Application received', 'We will email your decision within 1 business day. Reference 7Q2K-91.'], PENDING, ['Application received', 'Decision by email within 1 business day.'], PENDING][i],
    subtitle: 'One page. About five minutes.',
  };
}

function assumptionsV2(prd, i) {
  const L = (needle) => lineOf(prd, needle);
  const amt = L('how much they want to borrow');
  const out = L('Outcome after submit');
  const consent = L('credit check consent');
  const inc = L('employment and income');
  const d = [
    [['loan.purpose.options', 'purposeOptions', 'loan.purpose.options', 'loan.purpose.options', 'loan_purpose_options'], 'Which loan purposes can be chosen?', ['5 options', '4 options', '5 options', '4 options', '4 options'], ['Debt consolidation, home improvement, car, medical, other', 'Consolidate debt, big purchase, home, something else', 'Debt consolidation, home improvement, vehicle, education, other', 'Debt consolidation, home improvement, major purchase, other', 'Debt, home, auto, other'], 'data', 'low', amt],
    [['reference.format', 'referenceFormat', 'reference.format', null, 'reference_format'], 'What does the application reference look like?', ['fl-#####', '####-##', 'fl-#####', null, 'fl-#####'], ['FL- plus five digits', 'Four characters, dash, two digits', 'FL- plus five digits', null, 'FL- plus five digits'], 'copy', 'low', out],
    [['consent.checkbox', 'consentCheckbox', 'consent.checkbox', 'consent.checkbox', 'consent_checkbox'], 'How is credit-check consent captured?', ['checkbox', 'checkbox', 'checkbox', 'checkbox', 'checkbox'], ['An unticked checkbox, required', 'An unticked checkbox, required', 'An unticked checkbox, required', 'An unticked checkbox, required', 'An unticked checkbox, required'], 'security', 'high', consent],
    [['income.period', 'incomePeriod', 'income.period', 'income.period', 'income_period'], 'Is income entered per year or per month?', ['annual', 'annual', 'annual', 'annual', 'annual'], ['Annual', 'Annual', 'Annual', 'Annual', 'Annual'], 'data', 'medium', inc],
    [['currency', 'currency', 'currency', 'currency', 'currency'], 'Which currency are amounts in?', ['usd', 'usd', 'usd', 'usd', 'usd'], ['US dollars', 'US dollars', 'US dollars', 'US dollars', 'US dollars'], 'data', 'low', amt],
    [['brand.color', 'brandColor', 'brand.color', 'brand.color', 'brand_color'], 'What is the primary colour?', ['teal', 'indigo', 'forest green', 'lime on black', 'orange'], ['Teal', 'Indigo', 'Forest green', 'Lime on near-black', 'Orange'], 'cosmetic', 'low', null],
  ];
  return d
    .filter((row) => row[0][i])
    .map(([keys, question, values, choices, category, severity, ref]) => ({ key: keys[i], question, choice: choices[i], value: values[i], ...(ref || { prd_line: null }), category, severity }));
}

function writeRun(name, prdFile, variants, assumptionsFor) {
  const dir = join(root, 'examples', 'runs', name);
  rmSync(dir, { recursive: true, force: true });
  const prd = readFileSync(join(root, 'examples', prdFile), 'utf8');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'spec.md'), prd);
  writeFileSync(join(dir, 'run.json'), `${JSON.stringify({ id: name, specName: prdFile, n: variants.length, provenance: PROVENANCE, agents: variants.map((v) => v.agent), fixture: true }, null, 2)}\n`);
  variants.forEach((v, i) => {
    const b = join(dir, `build-${i + 1}`);
    mkdirSync(b, { recursive: true });
    writeFileSync(join(b, 'index.html'), page({ ...v, ...v.style }));
    writeFileSync(join(b, 'assumptions.json'), `${JSON.stringify({ version: 1, agent: v.agent, assumptions: assumptionsFor(prd, i) }, null, 2)}\n`);
    writeFileSync(join(b, 'meta.json'), `${JSON.stringify({ agent: v.agent, fixture: true }, null, 2)}\n`);
  });
}

writeRun('loan-v1', 'loan-application.md', V1, assumptionsV1);
writeRun('loan-v2', 'loan-application.v2.md', V1.map(v2Variant), assumptionsV2);
process.stdout.write('wrote examples/runs/loan-v1 and loan-v2 (illustrative fixture)\n');
